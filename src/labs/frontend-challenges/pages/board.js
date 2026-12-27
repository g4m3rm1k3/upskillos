const DRAGS = { text: 'Any row can be dragged to any place, also to the top and the bottom.', run: async t => {
  const rows = () => t.all('li')
  const words = row => row.textContent.replace(/[^a-z ]/gi, '').trim()
  if (rows().length < 3) return `Found ${rows().length} rows.`
  if (rows().some(row => !row.draggable)) return 'Some rows cannot be picked up.'
  const [first, , last] = rows()
  await t.drag(first, rows().at(-1), 'lower')
  if (words(rows().at(-1)) !== words(first)) return 'Dragging the first row to the bottom does not work.'
  await t.drag(last, rows()[0], 'upper')
  if (words(rows()[0]) !== words(last)) return 'Dragging a row to the top does not work.'
  return rows().length === new Set(rows().map(words)).size || 'A row is on the page twice.'
} }
const buttons = `async t => {
  const rows = () => t.all('li')
  if (rows().length < 3) return 'Found ' + rows().length + ' rows.'
  const second = rows()[1]
  const name = row => row.childNodes[0].textContent.trim()
  const button = second.querySelector('button')
  if (!button) return 'There is no button in the second row.'
  const wanted = name(second)
  await t.press(button)
  if (name(rows()[0]) !== wanted) return 'The first button in the second row does not move it up.'
  if (!t.focused() || !rows()[0].contains(t.focused()) || !t.kept()) return 'The keyboard loses its place after a move.'
  await t.press(rows()[0].querySelector('button'))
  return (name(rows()[0]) === wanted && rows().length >= 3) || 'Moving the first row up breaks the list.'
}`
const BUTTONS = { text: 'The first button in a row moves it up, keeps the keyboard there, and does no harm on the first row.', run: { toString: () => buttons } }
const NAMES = { text: 'Every button has a name of its own, and a message says where the row went.', run: async t => {
  const all = t.all('li button')
  if (!all.length) return 'There are no buttons in the rows.'
  const names = all.map(button => button.getAttribute('aria-label') ?? button.textContent.trim())
  if (new Set(names).size !== names.length) return `Two buttons have the same name: "${names.find((name, i) => names.indexOf(name) !== i)}".`
  await t.press(t.all('li')[1].querySelector('button'))
  return /\b(1|first|top)\b/i.test(t.one('[role="status"]').innerText) || `The message says "${t.one('[role="status"]').innerText.trim()}". It should say that the row is now number 1.`
} }
const DRAG_JS = "const list = document.querySelector('ol')\nconst message = document.querySelector('[role=\"status\"]')\nlet dragged = null\n\nlist.addEventListener('dragstart', event => {\n  dragged = event.target\n  dragged.classList.add('moving')\n})\nlist.addEventListener('dragend', () => {\n  dragged.classList.remove('moving')\n  dragged = null\n})\nlist.addEventListener('dragover', event => {\n  event.preventDefault()\n  const row = event.target.closest('li')\n  if (!dragged || !row || row === dragged) return\n  const box = row.getBoundingClientRect()\n  if (event.clientY > box.top + box.height / 2) row.after(dragged)\n  else row.before(dragged)\n})"
const BUTTON_JS = "\n\nfor (const row of list.children) {\n  const name = row.textContent\n  const up = document.createElement('button')\n  up.textContent = '↑'\n  up.setAttribute('aria-label', 'Move ' + name + ' up')\n  row.append(up)\n  up.addEventListener('click', () => {\n    row.previousElementSibling?.before(row)\n    up.focus()\n    message.textContent = name + ' is now number ' + ([...list.children].indexOf(row) + 1)\n  })\n}"

export default [
  {
    id: 'playlist', page: 'board', level: 'Guided', title: 'Road trip playlist',
    brief: 'The songs look good, and you cannot move them. Make them follow the mouse, then add a button for everyone who cannot drag.',
    starter: {
      html: '<h1>Road trip</h1>\n<ol>\n  <li draggable="true">Windows down</li>\n  <li draggable="true">Second gear</li>\n  <li draggable="true">Almost there</li>\n</ol>',
      css: 'body {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #cffafe;\n}\n\nol {\n  display: grid;\n  gap: 8px;\n  padding: 0;\n  list-style-position: inside;\n}\n\nli {\n  padding: 14px;\n  background: white;\n  border-radius: 10px;\n  cursor: grab;\n}\n\nbutton {\n  float: right;\n}',
    },
    tasks: [
      { file: 'js', add: "const list = document.querySelector('ol')", do: 'Find the list and call it list.', hint: 'It is an ordered list. What is its tag?', read: 'board/pick' },
      { file: 'js', add: 'let dragged = null', do: 'Make a variable called dragged that can change, with nothing in it yet.', hint: 'Not const, because it will change. The word for "nothing" has four letters.', read: 'board/pick' },
      { file: 'js', add: "list.addEventListener('dragstart', event => {", do: 'Listen on the list for a drag that starts. Take the event as event.', hint: 'The name of the event is "drag" and "start" as one word.', read: 'board/pick' },
      { file: 'js', add: 'dragged = event.target', do: 'Inside, remember the row that was picked up.', hint: 'The event knows what it happened to.', read: 'board/pick' },
      { file: 'js', add: "list.addEventListener('dragover', event => {", do: 'Below that listener, add one for something being dragged over the list.', hint: 'The same shape with another event: "drag" and "over".', read: 'board/drop' },
      { file: 'js', add: 'event.preventDefault()', do: 'Inside, stop the browser from refusing the drop.', hint: 'The same method that keeps a form from loading a new page.', read: 'board/drop' },
      { file: 'js', add: "const row = event.target.closest('li')", do: 'Find the row under the mouse: go up from the target of the event to the nearest li. Call it row.', hint: 'The method that goes up is named after "the nearest one".', read: 'board/drop' },
      { file: 'js', add: 'if (!row || row === dragged) return', do: 'Stop here if there is no row, or if it is the one you are dragging.', hint: 'Two questions with "or" between them, and the word that leaves a function.', read: 'board/drop' },
      { file: 'js', add: 'const box = row.getBoundingClientRect()', do: 'Get the position of that row on the screen, and call it box.', hint: 'It is a long name: get, bounding, client, rect.', read: 'board/half' },
      { file: 'js', add: 'if (event.clientY > box.top + box.height / 2) row.after(dragged)', do: 'If the mouse is below the middle of the box, put the dragged row after this one. Do it on one line.', hint: 'clientY is how far down the mouse is. The middle is the top plus half of the height.', read: 'board/half' },
      { file: 'js', add: 'else row.before(dragged)', do: 'If not, put it before. Now drag a song to the bottom.', hint: 'One word starts the other half of an if.', read: 'board/half' },
      { file: 'js', add: 'for (const song of list.children) {', do: 'At the end, go through all the children of the list, and call each one song.', hint: 'An element has a property with everything directly inside it.', read: 'board/buttons' },
      { file: 'js', add: "const up = document.createElement('button')", do: 'Inside, make a button and call it up.', hint: 'The same way you make any element.', read: 'board/buttons' },
      { file: 'js', add: "up.textContent = 'Move ' + song.textContent + ' up'", do: "Give it the words 'Move ', then the name of the song, then ' up'.", hint: 'Join three pieces with a plus. Mind the spaces.', read: 'board/buttons' },
      { file: 'js', add: 'song.append(up)', do: 'Put it in the song.', hint: 'The parent takes the child.', read: 'board/buttons' },
      { file: 'js', add: 'song.previousElementSibling?.before(song)', do: 'Add a click listener to up. In it, put the song before the one above it, if there is one.', hint: 'The one above is the previous sibling that is an element. A question mark and a dot skip it when there is none.', read: 'board/buttons' },
    ],
    help: [['Pick up', 'board', 'pick'], ['Move', 'board', 'drop'], ['Go last', 'board', 'half'], ['Buttons', 'board', 'buttons']],
  },
  {
    id: 'morning-plan', page: 'board', level: 'Brief', title: 'Plan a morning',
    brief: 'Make a list of at least three things to do in the morning. People can drag them into order, or move one up with a button. Say where it went in an element with role="status".',
    tests: [DRAGS, BUTTONS, NAMES],
    help: [['Pick up', 'board', 'pick'], ['Move', 'board', 'drop'], ['Go last', 'board', 'half'], ['Buttons', 'board', 'buttons'], ['Message', 'board', 'announce']],
  },
  {
    id: 'parade', page: 'board', level: 'Match it', title: 'Parade order',
    brief: 'Start from nothing and match the goal. Drag the rows, and use the arrows with the keyboard. Colors: page #fff1f2, rows white with a line of #e11d48 around them, words #4c0519.',
    target: {
      html: '<h1>Parade order</h1>\n<ol>\n  <li draggable="true">Brass band</li>\n  <li draggable="true">Fire engine</li>\n  <li draggable="true">Stilt walkers</li>\n  <li draggable="true">Dogs in hats</li>\n</ol>\n<p role="status"></p>',
      css: 'body { margin: 0; padding: 32px; font-family: system-ui, sans-serif; color: #4c0519; background: #fff1f2; }\nol { display: grid; gap: 10px; padding: 0; list-style-position: inside; }\nli { padding: 16px; border: 2px solid #e11d48; border-radius: 12px; background: white; cursor: grab; }\n.moving { opacity: 0.4; }\nbutton { float: right; margin: -5px 0; padding: 4px 12px; border: 0; border-radius: 6px; background: #ffe4e6; color: inherit; font: inherit; }\n:focus-visible { outline: 3px solid #1d4ed8; }',
      js: DRAG_JS + BUTTON_JS,
    },
    tests: [
      { text: 'It has the same rows and colors, and the rows are numbered.', run: t => {
        const rows = t.all('ol > li')
        if (rows.map(row => row.childNodes[0].textContent.trim().toLowerCase()).join() !== 'brass band,fire engine,stilt walkers,dogs in hats') return 'The rows are different, or they are not in an ordered list.'
        if (t.apart(t.pageColor(), [255, 241, 242]) > 8) return 'The page is a different color.'
        const style = t.css(rows[0])
        if (t.apart(t.rgb(style.borderTopColor), [225, 29, 72]) > 25 || parseFloat(style.borderTopWidth) < 1) return 'The line around the rows is different.'
        return (style.display === 'list-item' && style.listStyleType !== 'none') || 'The numbers are gone. Some values of display take them away.'
      } },
      DRAGS, BUTTONS, NAMES,
    ],
    help: [['Rows', 'board', 'look'], ['Move', 'board', 'drop'], ['Go last', 'board', 'half'], ['Buttons', 'board', 'buttons'], ['Arrows on the right', 'board', 'buttonlook']],
  },
]
