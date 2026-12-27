// Quick lookup for Style a Page: one question, the code, and a sentence. For someone who knows roughly what
// they want and has forgotten how it is written. No worked examples: those are the pages.
//   file: the language, which gives a group its color
//   ask: the question in plain words   name: the proper term   uses: code that this tip explains, so a
//   line in a step can link here       words: anything else people might search for
export const TIP_GROUPS = [
  { file: 'html', title: 'Write an element', tips: [
    { id: 'html-link', ask: 'A link', name: 'Anchor', code: '<a href="#visit">Visit</a>\n<a href="https://example.com">Another site</a>', text: 'A hash goes to the element on this page with that id. Without href it is not a link.', words: 'href url jump', uses: /<a href/ },
    { id: 'html-image', ask: 'A picture', name: 'Image', code: '<img src="garden.jpg" alt="Rows of lettuce">', text: 'alt says what is in it, for people who cannot see it. Use alt="" when it is only decoration.', words: 'img photo alt' },
    { id: 'html-list', ask: 'A list', name: 'ul, ol and li', code: '<ul>\n  <li>First</li>\n  <li>Second</li>\n</ul>', text: 'ul has dots. ol has numbers.', words: 'bullets numbered', uses: /<ol>|<li>/ },
    { id: 'html-label', ask: 'A field with a name', name: 'Label and input', code: '<label for="email">Email</label>\n<input id="email" type="email" required>', text: 'for and id have to match. required does not take a value.', words: 'form text box', uses: /<label for|<input/ },
    { id: 'html-select', ask: 'A dropdown', name: 'Select', code: '<label>\n  Show\n  <select>\n    <option>All</option>\n    <option>Booked</option>\n  </select>\n</label>', text: 'With the field inside the label, you do not need for and id.', words: 'options choose', uses: /<select>|<option>/ },
    { id: 'html-choice', ask: 'Tick boxes, or one of a few', name: 'Checkbox and radio button', code: '<label><input type="checkbox" name="news"> Send me news</label>\n\n<label><input type="radio" name="size" value="s"> Small</label>\n<label><input type="radio" name="size" value="l"> Large</label>', text: 'Radio buttons with the same name belong together: only one can be on.', words: 'checkbox tick radio' },
    { id: 'html-table', ask: 'A table', name: 'Table', code: '<table>\n  <thead><tr><th>Name</th><th>Seats</th></tr></thead>\n  <tbody><tr><td>Herbs</td><td>8</td></tr></tbody>\n</table>', text: 'tr is a row, th is a heading, td is a cell.', words: 'rows columns', uses: /<tr>|<th>|<thead>/ },
    { id: 'html-dialog', ask: 'A popup', name: 'Dialog', code: '<dialog>\n  <h2>Are you sure?</h2>\n  <button>Close</button>\n</dialog>', text: 'Closed until JavaScript calls showModal().', words: 'modal', uses: /<dialog/ },
    { id: 'html-details', ask: 'Something that folds open, without JavaScript', name: 'Details and summary', code: '<details>\n  <summary>Can I bring my dog?</summary>\n  <p>Yes, on a lead.</p>\n</details>', text: 'summary is the part you press.', words: 'accordion collapse expand' },
    { id: 'html-page', ask: 'The empty page to start from', name: 'HTML document', code: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My page</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <script src="script.js"></script>\n</body>\n</html>', text: 'The preview adds this for you. In a file of your own, you need it. Without the viewport line, a phone shrinks the whole page.', words: 'start new file doctype head boilerplate from scratch link script' },
    { id: 'html-comment', ask: 'A note that nobody sees', name: 'Comment', code: '<!-- in HTML -->\n\n/* in CSS */\n\n// in JavaScript', text: 'Each language has its own. Visitors can still read them in the source.', words: 'comment note' },
  ] },
  { file: 'css', title: 'Lay things out', tips: [
    { id: 'flex', ask: 'Put things in a row', name: 'Flexbox', code: 'display: flex;\ngap: 16px;\njustify-content: space-between;\nalign-items: center;', text: 'On the parent. justify-content works along the row, and align-items works across it.', words: 'beside horizontal align', uses: /display: flex|justify-content/ },
    { id: 'middle', ask: 'Center a box from side to side', name: 'Auto margins', code: 'max-width: 360px;\nmargin: 0 auto;', text: 'On the box itself. It needs a limit on its width.', words: 'center middle', uses: /0 auto/ },
    { id: 'fixed', ask: 'Pin something to the window', name: 'Fixed position', code: 'position: fixed;\nbottom: 16px;\nright: 16px;', text: 'It leaves the page and stays put while you scroll. Use position: sticky; with top: 0; to stay inside the page.', words: 'sticky stay corner toast', uses: /position: fixed/ },
    { id: 'over', ask: 'Put something in the corner of a box', name: 'Absolute position', code: '.card { position: relative; }\n.badge {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n}', text: 'It is placed from the nearest parent with a position. Without relative on the card, it goes to the corner of the page.', words: 'badge overlay relative on top' },
    { id: 'scroll', ask: 'Make one part scroll', name: 'Overflow', code: 'height: 300px;\noverflow: auto;', text: 'It needs both: a limit, and overflow. Use overflow-x for sideways.', words: 'scrollbar', uses: /overflow/ },
    { id: 'clamp', ask: 'Text that grows with the screen', name: 'clamp', code: 'font-size: clamp(36px, 6vw, 72px);', text: 'The smallest, the one you would like, and the biggest. Commas between them.', words: 'fluid responsive big', uses: /clamp/ },
    { id: 'ellipsis', ask: 'Cut off long text with …', name: 'Text overflow', code: 'overflow: hidden;\nwhite-space: nowrap;\ntext-overflow: ellipsis;', text: 'It needs all three lines.', words: 'dots truncate long' },
    { id: 'transition', ask: 'Make a change soft', name: 'Transition', code: 'button { transition: transform 0.2s; }\nbutton:hover { transform: translateY(-3px); }', text: 'It goes on the normal rule, not on :hover, so it is soft both ways.', words: 'animation fade smooth', uses: /transition: \w+-?\w* 0/ },
    { id: 'shadow', ask: 'A shadow', name: 'Box shadow', code: 'box-shadow: 0 8px 24px rgb(0 0 0 / 15%);', text: 'Sideways, down, blur, color.', words: 'lift depth', uses: /box-shadow/ },
  ] },
  { file: 'css', title: 'Select something', tips: [
    { id: 'sel-class', ask: 'Everything with a class', name: 'Class selector', code: '.card { }', text: 'A dot, then the class name. Capitals have to match.', uses: /^\.[a-z]/m },
    { id: 'sel-id', ask: 'The one thing with an id', name: 'ID selector', code: '#menu { }', text: 'A hash, then the id. Use an id once per page. For styles, a class is usually easier to override.' },
    { id: 'sel-type', ask: 'Every element of one kind', name: 'Type selector', code: 'button { }', text: 'The name of the element, with no dot.', uses: /^(button|main|body|h1|h2|p) \{/m },
    { id: 'sel-all', ask: 'Everything on the page', name: 'Universal selector', code: '* { }', text: 'Mostly used for box-sizing.', words: 'star asterisk', uses: /^\* \{/m },
    { id: 'sel-list', ask: 'Several things at once', name: 'Selector list', code: 'h1, p { }', text: 'A comma means "and".', words: 'comma multiple', uses: /^\w+, \w+ \{/m },
    { id: 'sel-inside', ask: 'Something inside something else', name: 'Descendant combinator', code: '.card p { }', text: 'A space means "anywhere inside".', words: 'space nested child' },
    { id: 'sel-child', ask: 'Only the direct children', name: 'Child combinator', code: '.card > p { }', text: 'Skips anything nested deeper.', words: 'greater than arrow' },
    { id: 'sel-next', ask: 'The element right after another', name: 'Next-sibling combinator', code: 'h2 + p { }', text: 'Both need the same parent. Use ~ in place of + for every one that follows.', words: 'plus tilde sibling' },
    { id: 'sel-both', ask: 'An element that has two classes', name: 'Compound selector', code: '.card.selected { }', text: 'No space between them. With a space it would mean "inside".' },
    { id: 'sel-attr', ask: 'By an attribute', name: 'Attribute selector', code: '[aria-expanded="false"] { }\ninput[type="email"] { }', text: 'Square brackets. Leave out the value to match any element that has the attribute.', words: 'square brackets data type', uses: /^\[|\[aria-|\[value/m },
    { id: 'sel-nth', ask: 'The first, the last, or every other one', name: 'Structural pseudo-classes', code: 'li:first-child { }\nli:last-child { }\nli:nth-child(even) { }\nli:nth-child(3) { }', text: 'They count among all the children of the same parent, starting at 1.', words: 'nth striped rows odd second' },
    { id: 'sel-not', ask: 'Everything except', name: 'Negation pseudo-class', code: 'button:not(.primary) { }', text: 'Whatever is in the brackets is left out.', words: 'exclude', uses: /:not\(/ },
    { id: 'sel-has', ask: 'A parent that contains something', name: 'Relational pseudo-class', code: '.card:has(img) { }', text: 'Styles the card, not the image. The old rule "CSS cannot select a parent" is no longer true.', words: 'parent selector contains has' },
  ] },
  { file: 'css', title: 'States and extras', tips: [
    { id: 'hover', ask: 'While the mouse is over it', name: ':hover', code: 'button:hover { }', text: 'One colon, no space before it.', words: 'mouse over', uses: /:hover/ },
    { id: 'focus', ask: 'When someone reaches it with the keyboard', name: ':focus-visible', code: 'button:focus-visible { }', text: 'Plain :focus also applies after a mouse click on many elements.', words: 'tab outline', uses: /:focus-visible/ },
    { id: 'disabled', ask: 'When it is switched off, or ticked', name: ':disabled and :checked', code: 'button:disabled { }\ninput:checked { }', text: ':checked works on checkboxes, radio buttons and options.', words: 'checkbox' },
    { id: 'after', ask: 'Add something before or after, without HTML', name: '::before and ::after', code: ".note::after {\n  content: '→';\n}", text: 'Two colons. It never appears without a content line, even an empty one: content: \'\'. It goes inside the element, after its content.', words: ':after :before pseudo-element icon decoration' },
    { id: 'placeholder', ask: 'The hint text, or selected text', name: '::placeholder and ::selection', code: 'input::placeholder { }\np::selection { }', text: 'Two colons, because each styles a part of an element.', words: 'highlight' },
    { id: 'colons', ask: 'One colon or two?', name: 'Pseudo-class or pseudo-element', code: 'a:hover { }\na::after { }', text: 'One colon is a state the element is in. Two colons is a part of the element.', words: 'double colon difference' },
    { id: 'media', ask: 'Only on small screens', name: 'Media query', code: '@media (max-width: 600px) {\n  .menu { display: none; }\n}', text: 'Whole rules go inside. Put it below the rules it changes, because the later one wins when they are equally specific.', words: 'phone mobile responsive breakpoint', uses: /@media/ },
    { id: 'variable', ask: 'Use one color in many places', name: 'Custom property (CSS variable)', code: ':root { --accent: #1d4ed8; }\nbutton { background: var(--accent); }', text: 'Two dashes to name it, var() to use it. :root makes it available everywhere.', words: 'reuse theme', uses: /var\(--|^\s*--/m },
    { id: 'center', ask: 'Center something both ways', name: 'Grid centering', code: 'display: grid;\nplace-items: center;', text: 'On the parent. For up and down, the parent has to be taller than its content.', words: 'middle', uses: /place-items/ },
    { id: 'columns', ask: 'As many columns as fit', name: 'Responsive grid', code: 'display: grid;\ngrid-template-columns: repeat(auto-fit, minmax(200px, 1fr));', text: 'On the parent. 200px is the narrowest a column may get.', words: 'wrap', uses: /auto-fit|minmax/ },
  ] },
  { file: 'js', title: 'Find elements', tips: [
    { id: 'js-one', ask: 'Get the first match', name: 'querySelector', code: "const card = document.querySelector('.card')", text: 'Any CSS selector works in the brackets. It gives null when nothing matches.', words: 'select get null', uses: /querySelector\(/ },
    { id: 'js-all', ask: 'Get every match', name: 'querySelectorAll', code: "const cards = document.querySelectorAll('.card')", text: 'Gives a NodeList, which is like an array. for...of and forEach work on it. For map or filter, make it an array first: [...cards].', words: 'nodelist array list', uses: /querySelectorAll/ },
    { id: 'js-inside', ask: 'Look inside one element only', name: 'element.querySelector', code: "const button = card.querySelector('button')", text: 'Start from the element instead of document.', words: 'within', uses: /(card|book|dialog)\.querySelector/ },
    { id: 'js-up', ask: 'Go up to a parent', name: 'closest', code: "const card = button.closest('.card')", text: 'Goes up from the element, starting with itself, to the first match. null if there is none.', words: 'ancestor container', uses: /closest/ },
    { id: 'js-loop', ask: 'Do something to every match', name: 'for...of loop', code: "for (const card of document.querySelectorAll('.card')) {\n  card.hidden = true\n}", text: 'Runs once for each. You do not need to make an array first.', words: 'repeat each foreach', uses: /for \(const/ },
  ] },
  { file: 'js', title: 'Change elements', tips: [
    { id: 'js-class', ask: 'Add, remove or flip a class', name: 'classList', code: "card.classList.add('selected')\ncard.classList.remove('selected')\ncard.classList.toggle('selected')\ncard.classList.contains('selected')", text: 'No dot in the name here. contains answers true or false.', words: 'has class', uses: /classList/ },
    { id: 'js-select-one', ask: 'Remove a class from all, and give it to the one I picked', name: 'Single selection', code: "for (const card of cards) {\n  card.addEventListener('click', () => {\n    for (const other of cards) other.classList.remove('selected')\n    card.classList.add('selected')\n  })\n}", text: 'Yes, looping is a correct way to do it. cards can come straight from querySelectorAll, so you do not need to build an array.', words: 'active tab highlight clear others selected only one array' },
    { id: 'js-select-short', ask: 'The same, without the inner loop', name: 'Single selection, short form', code: "document.querySelector('.selected')?.classList.remove('selected')\ncard.classList.add('selected')", text: 'Only one element ever has the class, so find that one and remove it. ?. means "only if it was found", so the first click does not fail.', words: 'active question mark dot optional chaining' },
    { id: 'js-text', ask: 'Change the words', name: 'textContent', code: "button.textContent = 'Restore'", text: 'Treats everything as plain text, so it is safe with words people typed. innerHTML is not.', words: 'innerhtml innertext', uses: /textContent/ },
    { id: 'js-hidden', ask: 'Hide or show something', name: 'hidden', code: 'panel.hidden = !panel.hidden', text: 'true hides it. If it will not hide, a display line in your CSS is overriding it.', words: 'toggle visible', uses: /\.hidden/ },
    { id: 'js-attr', ask: 'Read or set an attribute', name: 'getAttribute and setAttribute', code: "button.getAttribute('aria-expanded')\nbutton.setAttribute('aria-expanded', 'true')", text: 'What you read is always text, so false comes back as the word "false".', words: 'aria', uses: /setAttribute/ },
    { id: 'js-data', file: 'html', ask: 'Keep my own information on an element', name: 'dataset', code: '<li data-id="7">\n\nrow.dataset.id', text: 'data-id in the HTML is dataset.id in JavaScript. It is always text.', words: 'data attribute store' },
    { id: 'js-create', ask: 'Make a new element', name: 'createElement and append', code: "const row = document.createElement('li')\nrow.textContent = 'New row'\nlist.append(row)", text: 'It is not on the page until you append it.', words: 'add insert', uses: /createElement|append\(/ },
    { id: 'js-remove', ask: 'Delete an element, or empty one', name: 'remove and replaceChildren', code: 'row.remove()\nlist.replaceChildren()', text: 'replaceChildren with nothing in the brackets empties it.', words: 'clear', uses: /replaceChildren/ },
    { id: 'js-if', ask: 'Choose between two values', name: 'Ternary operator', code: "open ? 'Hide' : 'Show'", text: 'Question, then the answer for true, then the answer for false.', words: 'if else question mark colon', uses: / \? .* : / },
    { id: 'js-not', ask: 'Flip true and false', name: 'Not operator', code: '!open', text: 'Read ! as "not".', words: 'exclamation opposite', uses: /!\w+\.hidden/ },
  ] },
  { file: 'js', title: 'Events', tips: [
    { id: 'js-click', ask: 'Run code on a click', name: 'addEventListener', code: "button.addEventListener('click', () => {\n  // your code\n})", text: 'Hand over the function without calling it: save, not save().', words: 'press onclick', uses: /addEventListener/ },
    { id: 'js-which', ask: 'Which one was clicked?', name: 'event.target and event.currentTarget', code: "list.addEventListener('click', event => {\n  const row = event.target.closest('li')\n  if (!row) return\n})", text: 'target is exactly what was clicked, maybe an icon inside the row. currentTarget is what you put the listener on. One listener on the parent also covers rows you add later, which is called event delegation.', words: 'delegation parent', uses: /event\.target/ },
    { id: 'js-submit', ask: 'Stop a form reloading the page', name: 'preventDefault', code: "form.addEventListener('submit', event => {\n  event.preventDefault()\n})", text: 'Listen on the form, not the button, so the Enter key works too.', words: 'refresh enter', uses: /'submit'|preventDefault/ },
    { id: 'js-input', ask: 'React while someone types', name: 'input event', code: "box.addEventListener('input', () => {\n  console.log(box.value)\n})", text: "Use 'change' to wait until they finish. value is always text, even in a number box.", words: 'typing search field' },
    { id: 'js-key', ask: 'React to a key', name: 'keydown event', code: "document.addEventListener('keydown', event => {\n  if (event.key === 'Escape') close()\n})", text: "event.key is the name of the key, such as 'Enter' or 'ArrowDown'. close() stands for your own function.", words: 'keyboard escape enter' },
  ] },
  { file: 'js', title: 'Data and servers', tips: [
    { id: 'js-array', ask: 'A list of things', name: 'Array of objects', code: "const posts = [\n  { title: 'First', body: 'Hello' },\n  { title: 'Second', body: 'Hi again' },\n]\nposts[0].title\nposts.length", text: 'Counting starts at 0. Commas go between the things.', words: 'array object data', uses: /= \[|\.length/ },
    { id: 'js-function', ask: 'Code with a name', name: 'Function', code: "function showPost(post) {\n  return post.title\n}\n\nshowPost(posts[0])", text: 'Writing it does not run it. The last line runs it.', words: 'call parameter return', uses: /function \w+/ },
    { id: 'js-filter', ask: 'Keep some, or change each one', name: 'filter and map', code: "const long = posts.filter(post => post.title.length > 5)\nconst titles = posts.map(post => post.title)", text: 'Both give a new array and leave the old one alone.', words: 'array search list' },
    { id: 'js-if-else', ask: 'Do one thing or another', name: 'if and else', code: "if (count === 0) {\n  message.textContent = 'Nothing yet'\n} else {\n  message.textContent = count\n}", text: '=== asks. = puts a value in.', words: 'condition compare equals', uses: /if \(/ },
    { id: 'js-and-or', ask: 'And, or, not', name: 'Logical operators', code: 'isOpen && isNew\nisOpen || isNew\n!isOpen', text: '&& needs both. || needs one. ! turns it around.', words: 'and or not both either', uses: /&&|\|\|/ },
    { id: 'js-join', ask: 'Put a value inside a text', name: 'Template literal', code: "const name = 'Ada'\n\n`Hello, ${name}`", text: 'With backticks, the key above Tab. The same as \'Hello, \' + name.', words: 'string join plus backtick' },
    { id: 'js-fetch', ask: 'Get data from a server', name: 'fetch', code: "async function load() {\n  const response = await fetch('https://example.com/posts')\n  if (!response.ok) throw Error('Status ' + response.status)\n  return response.json()\n}", text: 'await only works inside an async function. Whoever calls load has to await it too.', words: 'api json request async await', uses: /fetch|await/ },
    { id: 'js-try', ask: 'Be ready for an error', name: 'try and catch', code: "try {\n  await load()\n} catch (error) {\n  message.textContent = 'Could not load it. Try again.'\n}", text: 'When something in try fails, the rest of it is skipped and catch runs.', words: 'fail offline exception', uses: /try \{/ },
    { id: 'js-save', ask: 'Remember something after a reload', name: 'localStorage', code: "localStorage.setItem('jobs', JSON.stringify(jobs))\nconst jobs = JSON.parse(localStorage.getItem('jobs')) ?? []", text: 'It only stores text, so JSON turns your data into text and back. ?? [] is for the first visit. It works on your own site, not in this preview.', words: 'save store keep persist json' },
    { id: 'js-look', ask: 'See what is in a variable', name: 'console.log', code: 'console.log(posts)', text: 'Here it shows below the preview. In a browser, press F12 and choose Console.', words: 'debug print' },
  ] },
]

export const TIPS = TIP_GROUPS.flatMap(group => group.tips)

/** The tips that explain the code of one change, at most four. */
export const tipsFor = code => TIPS.filter(tip => tip.uses?.test(code)).slice(0, 4)

/** The groups with only the tips that match every word typed. */
export function findTips(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return TIP_GROUPS.map(group => ({
    ...group,
    tips: group.tips.filter(tip => {
      const text = `${group.file} ${group.title} ${tip.ask} ${tip.name} ${tip.code} ${tip.words ?? ''}`.toLowerCase()
      return words.every(word => text.includes(word))
    }),
  })).filter(group => group.tips.length)
}
