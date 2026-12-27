const OPENS = { text: 'The popup is closed at the start, and the button on the page opens it as a modal.', run: async t => {
  const dialog = t.one('dialog')
  if (dialog.open) return 'It is open from the start.'
  await t.press(t.all('button').find(button => !dialog.contains(button)) ?? t.one('main'))
  if (!dialog.open) return 'Pressing the button does not open it.'
  return dialog.matches(':modal') || 'It opens, but the page behind it still works. There is another method for that.'
} }
const closes = `async t => {
  const dialog = t.one('dialog')
  const open = t.all('button').find(button => !dialog.contains(button))
  const inside = [...dialog.querySelectorAll('button')]
  if (!open) return 'There is no button on the page to open it.'
  if (inside.length !== 2) return 'There should be two buttons in the popup. Found ' + inside.length + '.'
  const said = []
  for (const button of inside) {
    await t.press(open)
    await t.press(button)
    if (dialog.open) return 'The button "' + t.label(button) + '" does not close it.'
    await t.pause(60)
    said.push(t.one('[role="status"]').innerText.trim())
  }
  const spoken = said.filter(Boolean).length
  if (spoken === 0) return 'No message appears after either button. Put it in an element with role="status".'
  if (spoken === 2 && said[0] === said[1]) return 'Both buttons give the same message.'
  return true
}`
const CLOSES = { text: 'Both buttons in it close it, and the page tells you when you said yes.', run: { toString: () => closes } }
const FORGETS = { text: 'After saying yes, opening it again and pressing Escape gives no message.', run: async t => {
  const dialog = t.one('dialog')
  const open = t.all('button').find(button => !dialog.contains(button))
  if (!open) return 'There is no button on the page to open it.'
  for (const button of dialog.querySelectorAll('button')) {
    await t.press(open)
    await t.press(button)
    await t.pause(60)
    if (!t.one('[role="status"]').innerText.trim()) continue
    await t.press(open)
    dialog.close() // what the Escape key does
    await t.pause(60)
    return !t.one('[role="status"]').innerText.trim() || 'The old answer is still remembered.'
  }
  return 'No button gives a message yet.'
} }
const NAME = { text: 'The popup has a name for screen readers.', run: t => {
  const dialog = t.one('dialog')
  const id = dialog.getAttribute('aria-labelledby')
  if (!id) return Boolean(dialog.getAttribute('aria-label')) || 'It has no aria-labelledby.'
  return Boolean(document.getElementById(id)?.textContent.trim()) || `Nothing on the page has the id "${id}".`
} }

export default [
  {
    id: 'empty-basket', page: 'dialog', level: 'Guided', title: 'Empty the basket?',
    brief: 'A shop asks before it throws everything away. The popup is written and styled. Make it open, close and answer.',
    starter: {
      html: '<h1>Your basket</h1>\n<button id="empty">Empty the basket</button>\n<dialog aria-labelledby="ask">\n  <h2 id="ask">Throw everything out?</h2>\n  <button value="keep">Keep it</button>\n  <button value="empty">Empty it</button>\n</dialog>\n<p role="status"></p>',
      css: 'body {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #fce7f3;\n}\n\nbutton {\n  padding: 10px 16px;\n  font: inherit;\n}',
    },
    tasks: [
      { css: ['dialog', 'border: 0;'], do: 'Remove the black line around the popup. You will see it when it opens.', hint: 'Select the popup by its tag. The value is a number.', read: 'dialog/surface' },
      { css: ['dialog', 'border-radius: 16px;'], do: 'Round its corners by 16px.', hint: 'The property you always round corners with.', read: 'dialog/surface' },
      { css: ['dialog::backdrop', 'background: rgb(80 7 36 / 60%);'], do: 'Give the sheet behind it a background of rgb(80 7 36 / 60%).', hint: 'The sheet is a part of the popup, so its selector has two colons.', read: 'dialog/backdrop' },
      { file: 'js', add: "const dialog = document.querySelector('dialog')", do: 'Find the popup and call it dialog.', hint: 'Its tag has the same name.', read: 'dialog/show' },
      { file: 'js', add: "const message = document.querySelector('[role=\"status\"]')", do: 'Find the element with the role status and call it message.', hint: 'Select by an attribute, in square brackets.', read: 'dialog/answer' },
      { file: 'js', add: "document.querySelector('#empty').addEventListener('click', () => {", do: 'Listen for a click on the button with the id empty. Do it in one line, without giving the button a name.', hint: 'Find it, then put a dot and add the listener right away.', read: 'dialog/show' },
      { file: 'js', add: "dialog.returnValue = ''", do: 'Inside, forget the last answer: set the return value of the dialog to an empty text.', hint: 'The property holds the word it was closed with. An empty text is two quotes.', read: 'dialog/fresh' },
      { file: 'js', add: "message.textContent = ''", do: 'Clear the old message too.', hint: 'The same empty text, in another place.', read: 'dialog/fresh' },
      { file: 'js', add: 'dialog.showModal()', do: 'Then open it, so that the page behind it waits.', hint: 'There are two methods that open it. You want the one that is modal.', read: 'dialog/show' },
      { file: 'js', add: "for (const button of dialog.querySelectorAll('button')) {", do: 'Below the listener, go through every button in the dialog, and call each one button.', hint: 'A for...of loop. Look inside the dialog, not the whole document.', read: 'dialog/close' },
      { file: 'js', add: 'dialog.close(button.value)', do: 'Inside the loop, add a click listener to the button that closes the dialog and hands over the value of the button.', hint: 'What you hand over goes in the brackets of close.', read: 'dialog/answer' },
      { file: 'js', add: "dialog.addEventListener('close', () => {", do: 'At the end, listen for the dialog closing.', hint: 'The dialog has an event with the same name as the method.', read: 'dialog/answer' },
      { file: 'js', add: "if (dialog.returnValue === 'empty') message.textContent = 'The basket is empty.'", do: "Inside, if the return value is 'empty', make the message 'The basket is empty.'", hint: 'Compare with three equals signs. One line is enough.', read: 'dialog/answer' },
    ],
    help: [['Open', 'dialog', 'show'], ['Close', 'dialog', 'close'], ['Answer', 'dialog', 'answer']],
  },
  {
    id: 'cancel-booking', page: 'dialog', level: 'Brief', title: 'Cancel the booking?',
    brief: 'Someone presses "Cancel my booking". Ask if they are sure, with two buttons, and say so when it is canceled. Think about the words: a button called "Cancel" would be very confusing here.',
    tests: [OPENS, CLOSES, FORGETS, NAME],
    help: [['Open', 'dialog', 'show'], ['Close', 'dialog', 'close'], ['Answer', 'dialog', 'answer'], ['Start clean', 'dialog', 'fresh'], ['Name', 'dialog', 'name']],
  },
  {
    id: 'adopt', page: 'dialog', level: 'Match it', title: 'Adopt a tree',
    brief: 'Start from nothing and match the goal: the page, the popup, the dark sheet and the message at the bottom. Colors: page #ecfdf5, main buttons #166534, quiet button #dcfce7, message #14532d.',
    target: {
      html: '<h1>The old orchard</h1>\n<button id="open">Adopt a tree</button>\n<dialog aria-labelledby="ask">\n  <h2 id="ask">Adopt the pear tree?</h2>\n  <p>You get a letter from it every autumn.</p>\n  <div class="actions">\n    <button value="no" class="quiet">Not today</button>\n    <button value="yes">Adopt it</button>\n  </div>\n</dialog>\n<p role="status"></p>',
      css: 'body { margin: 0; padding: 32px; font-family: system-ui, sans-serif; color: #14532d; background: #ecfdf5; }\nbutton { padding: 10px 18px; border: 0; border-radius: 999px; background: #166534; color: white; font: inherit; }\n.quiet { background: #dcfce7; color: #166534; }\ndialog { max-width: 340px; padding: 28px; border: 0; border-radius: 20px; }\ndialog::backdrop { background: rgb(5 46 22 / 70%); }\nh2 { margin: 0 0 8px; }\np { margin: 0; }\n.actions { display: flex; justify-content: end; gap: 8px; margin-top: 24px; }\n[role="status"]:not(:empty) { position: fixed; bottom: 20px; left: 32px; padding: 12px 18px; border-radius: 10px; background: #14532d; color: white; }',
      js: "const dialog = document.querySelector('dialog')\nconst message = document.querySelector('[role=\"status\"]')\ndocument.querySelector('#open').addEventListener('click', () => {\n  dialog.returnValue = ''\n  message.textContent = ''\n  dialog.showModal()\n})\nfor (const button of dialog.querySelectorAll('button')) {\n  button.addEventListener('click', () => dialog.close(button.value))\n}\ndialog.addEventListener('close', () => {\n  if (dialog.returnValue === 'yes') message.textContent = 'The pear tree is yours.'\n})",
    },
    tests: [
      { text: 'The popup looks the same: round corners, no line around it, and a dark sheet behind it.', run: async t => {
        const dialog = t.one('dialog')
        if (t.apart(t.pageColor(), [236, 253, 245]) > 12) return 'The page is a different color.'
        await t.press(t.all('button').find(button => !dialog.contains(button)) ?? dialog)
        const style = t.css(dialog)
        if (parseFloat(style.borderTopWidth) > 0) return 'There is still a line around it.'
        if (Math.abs(parseFloat(style.borderTopLeftRadius) - 20) > 7) return 'The corners are different.'
        const sheet = getComputedStyle(dialog, '::backdrop').backgroundColor.match(/[\d.]+/g)?.map(Number) ?? []
        return (sheet[3] ?? 1) >= 0.45 || 'The sheet behind it is too light.'
      } },
      OPENS, CLOSES, FORGETS,
      { text: 'The message is pinned near the bottom of the window, and there is no empty box before it appears.', run: async t => {
        const dialog = t.one('dialog')
        const message = t.one('[role="status"]')
        if (t.css(message).position === 'fixed' && message.getBoundingClientRect().height > 4) return 'An empty box is showing at the start.'
        const open = t.all('button').find(button => !dialog.contains(button))
        for (const button of dialog.querySelectorAll('button')) {
          await t.press(open); await t.press(button); await t.pause(60)
          if (message.innerText.trim()) return (t.css(message).position === 'fixed' && innerHeight - message.getBoundingClientRect().bottom < 60) || 'The message is not pinned to the bottom.'
        }
        return 'No message appears.'
      } },
      NAME,
    ],
    help: [['Popup', 'dialog', 'surface'], ['Sheet', 'dialog', 'backdrop'], ['Answer', 'dialog', 'answer'], ['Message', 'dialog', 'toast']],
  },
]
