const NAMED = { text: 'Every field has a name that is connected to it.', run: t => {
  const fields = t.all('input, select, textarea')
  if (!fields.length) return 'There is no field.'
  const alone = fields.find(field => !field.labels?.length || !field.labels[0].innerText.trim())
  return !alone || `The field ${alone.id ? `"${alone.id}"` : `of type "${alone.type}"`} has no label connected to it.`
} }
const REFUSES = { text: 'A wrong email address gets an explanation in words, and nothing is sent.', run: async t => {
  for (const field of t.all('input')) await t.enter(field, field.type === 'email' ? 'cat' : 'Robin')
  const before = document.body.innerText
  await t.press(t.one('form button'))
  if (t.reloaded) return 'The form was sent, and the page would reload.'
  return document.body.innerText.length > before.length + 5 || 'No words appear on the page. Pop-ups from the browser do not count here.'
} }
const accepts = `async t => {
  for (const field of t.all('input')) await t.enter(field, 'cat')
  await t.press(t.one('form button'))
  const wrong = document.body.innerText
  for (const field of t.all('input')) await t.enter(field, field.type === 'email' ? 'robin@example.com' : 'Robin')
  await t.press(t.one('form button'))
  if (t.reloaded) return 'The page would reload. Stop the browser from doing that.'
  const right = document.body.innerText
  if (right === wrong) return 'It says the same for a right address as for a wrong one.'
  const status = t.one('[role="status"]').innerText.trim()
  return status.length > 3 || 'There is no message in an element with role="status".'
}`
// Written as text because both levels use it and it is sent to the page as text anyway.
const ACCEPTS = { text: 'A right address gets a message instead, without a reload.', run: { toString: () => accepts } }
const STACKED = { text: 'The fields are one above the other, and the button is as wide as they are.', at: [360, 900], run: t => {
  const boxes = [...t.all('form input'), t.one('form button')].map(item => item.getBoundingClientRect())
  if (t.scrollsSideways()) return `In a window ${innerWidth}px wide, the page scrolls sideways.`
  if (boxes.some((box, i) => i && box.top < boxes[i - 1].bottom)) return 'Some of them are side by side, or overlap.'
  return boxes.every(box => Math.abs(box.width - boxes[0].width) < 3) || 'They are not all the same width.'
} }

export default [
  {
    id: 'plant-swap-form', page: 'form', level: 'Guided', title: 'Plant swap sign-up',
    brief: 'The form looks finished, but it is hard to use and it does nothing. Fix the HTML first, then make it answer.',
    starter: {
      html: '<form>\n  <h1>Plant swap</h1>\n  <label>Email</label>\n  <input id="email">\n  <p id="problem"></p>\n  <button>Sign up</button>\n  <p role="status"></p>\n</form>',
      css: '* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #ecfccb;\n}\n\nform {\n  max-width: 340px;\n  margin: 0 auto;\n  padding: 24px;\n  background: white;\n  border-radius: 12px;\n}\n\nh1, p {\n  margin: 0;\n}\n\ninput, button {\n  padding: 10px;\n  font: inherit;\n}',
    },
    tasks: [
      { file: 'html', add: 'for="email"', do: 'Connect the label to the field with the id email.', hint: 'The label gets an attribute that says who it is for.', read: 'form/label' },
      { file: 'html', add: 'type="email"', do: 'Tell the browser that this field takes an email address.', hint: 'One attribute on the input says what kind of answer it takes.', read: 'form/types' },
      { css: ['form', 'display: grid;'], do: 'Give every child of the form its own row.', hint: 'The parent arranges the children. You know this declaration.', read: 'form/stack' },
      { css: ['form', 'gap: 10px;'], do: 'Put 10px between the rows.', hint: 'The same property as in every grid.', read: 'form/stack' },
      { css: ['#problem', 'color: #b91c1c;'], do: 'The element with the id problem will hold the error. Give it the color #b91c1c.', hint: 'A dot is for a class. What is for an id?', read: 'form/errors' },
      { file: 'html', add: '<form novalidate>', do: 'Turn off the pop-ups of the browser, so you can use your own words.', hint: 'It is an attribute on the form without a value. It says: no validation.', read: 'form/errors' },
      { file: 'js', add: "const form = document.querySelector('form')", do: 'Find the form and call it form.', hint: 'Start as you always do: const, a name, and a question to the document.', read: 'form/submit' },
      { file: 'js', add: "const email = document.querySelector('#email')", do: 'Find the field by its id and call it email.', hint: 'The selector is the same as in CSS.', read: 'form/errors' },
      { file: 'js', add: "const problem = document.querySelector('#problem')", do: 'Find the place for the error and call it problem.', hint: 'The same again, with another id.', read: 'form/errors' },
      { file: 'js', add: "form.addEventListener('submit', event => {", do: 'Listen for the form being sent. Take the event as a parameter called event.', hint: 'Listen on the form, not on the button. The name of the event is the word for sending a form.', read: 'form/submit' },
      { file: 'js', add: 'event.preventDefault()', do: 'Inside, stop the browser from loading a new page.', hint: 'It is a method of the event. Its name says: prevent what you do by default.', read: 'form/submit' },
      { file: 'js', add: "problem.textContent = email.validity.valid ? '' : 'Enter an email address.'", do: "Set the words of problem: nothing if the email is valid, and 'Enter an email address.' if it is not.", hint: 'The field knows whether it is right: look at its validity. Then choose between two texts with ? and :.', read: 'form/errors' },
      { file: 'js', add: 'if (!email.validity.valid) return', do: 'If the email is not valid, leave the function here.', hint: 'An if on one line, a "not", and the word that leaves a function.', read: 'form/errors' },
      { file: 'js', add: "document.querySelector('[role=\"status\"]').textContent = 'You are signed up.'", do: "Below that, find the element with the role status and give it the words 'You are signed up.'", hint: 'An attribute selector goes in square brackets. You can use what you find right away, without giving it a name.', read: 'form/message' },
    ],
    help: [['Labels', 'form', 'label'], ['Sending', 'form', 'submit'], ['Errors', 'form', 'errors']],
  },
  {
    id: 'library-card', page: 'form', level: 'Brief', title: 'Library card',
    brief: 'People ask for a library card with their name and email address. Explain a wrong address in your own words, and thank them when it is right. Put the thanks in an element with role="status".',
    tests: [NAMED, STACKED, REFUSES, ACCEPTS],
    help: [['Labels', 'form', 'label'], ['Rows', 'form', 'stack'], ['Errors', 'form', 'errors'], ['Message', 'form', 'message']],
  },
  {
    id: 'boat-trip', page: 'form', level: 'Match it', title: 'Book a boat trip',
    brief: 'Start from nothing and match the goal. Send it empty, send it with a wrong address, and send it with a right one. Colors: page #dbeafe, button #1e40af, error #b91c1c.',
    target: {
      html: '<form novalidate>\n  <h1>Seal watching</h1>\n  <label for="email">Your email</label>\n  <input id="email" type="email" aria-describedby="error">\n  <p id="error"></p>\n  <button>Book a seat</button>\n  <p role="status"></p>\n</form>',
      css: '* { box-sizing: border-box; }\nbody { margin: 0; padding: 40px 24px; font-family: system-ui, sans-serif; color: #172554; background: #dbeafe; }\nform { display: grid; gap: 10px; max-width: 360px; margin: 0 auto; padding: 28px; background: white; border-radius: 16px; }\nh1, p { margin: 0; }\nlabel { font-weight: 600; }\ninput { padding: 10px 12px; border: 1px solid #64748b; border-radius: 8px; font: inherit; }\nbutton { padding: 12px; border: 0; border-radius: 8px; background: #1e40af; color: white; font: inherit; }\n#error { color: #b91c1c; }\n[aria-invalid="true"] { border: 2px solid #b91c1c; }',
      js: "const form = document.querySelector('form')\nconst email = document.querySelector('#email')\nconst error = document.querySelector('#error')\nconst message = document.querySelector('[role=\"status\"]')\nform.addEventListener('submit', event => {\n  event.preventDefault()\n  const isRight = email.value !== '' && email.validity.valid\n  email.setAttribute('aria-invalid', !isRight)\n  error.textContent = isRight ? '' : 'Enter an address like name@example.com.'\n  message.textContent = isRight ? 'See you at the pier!' : ''\n  if (!isRight) email.focus()\n})",
    },
    tests: [
      { text: 'It has the same colors, and a white card in the middle that stops growing.', at: [1000], run: t => {
        const form = t.one('form')
        if (t.apart(t.pageColor(), [219, 234, 254]) > 15) return 'The page is a different color.'
        if (t.apart(t.rgb(t.css(form).backgroundColor), [255, 255, 255]) > 4) return 'The form is not white.'
        if (Math.abs(form.getBoundingClientRect().width - 360) > 25) return `The form is ${Math.round(form.getBoundingClientRect().width)}px wide.`
        if (t.offCenter(form).x > 4) return 'The form is not in the middle.'
        return t.apart(t.rgb(t.css(t.one('form button')).backgroundColor), [30, 64, 175]) <= 25 || 'The button is a different color.'
      } },
      NAMED, STACKED, REFUSES, ACCEPTS,
      { text: 'After a mistake, the field gets a red edge and the cursor.', run: async t => {
        const email = t.one('input')
        const before = t.css(email).borderTopColor
        await t.press(t.one('form button'))
        if (t.css(email).borderTopColor === before) return 'The edge of the field does not change.'
        return t.focused() === email || 'The cursor is not in the field.'
      } },
    ],
    help: [['Card', 'form', 'surface'], ['Errors', 'form', 'errors'], ['Red edge', 'form', 'mark'], ['Message', 'form', 'message']],
  },
]
