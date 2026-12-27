// Frontend Challenges. Each topic uses only what its page in the Style a Page reference teaches, in three levels:
//   Guided    `tasks`: one change at a time, in words, with a hint and a place to read. Never the code itself.
//             check.js finds each one in the learner's code.
//   Brief     `tests`: what it has to do, not how.
//   Match it  `target`: a finished page to use and copy, look and behavior, without its code. Also `tests`.
// `tests` run in the browser on the learner's real page: tests.js explains them.
// Projects put several pages together, so there is no one right answer and the learner ticks off `checks`.
// `help` and `read` are places in the reference: page id, then step id or selector.
import api from './pages/api.js'
import board from './pages/board.js'
import dialog from './pages/dialog.js'
import form from './pages/form.js'
import hero from './pages/hero.js'
import menu from './pages/menu.js'
import sidebar from './pages/sidebar.js'
import table from './pages/table.js'
import theme from './pages/theme.js'
import { INVENTORY_TESTS, MARKET_TESTS, QUESTION_TESTS, TICKET_TESTS } from './tests.js'

const BOOKS = ['Morning Tides', 'The Clockmaker', 'Paper Birds'].map((title, i) =>
  `  <article class="book">\n    <h2>${title}</h2>\n    <button>Hide note</button>\n    <p>${['Read on the train. Loved the ending.', 'Slow start, but worth it.', 'Lend this one to a friend.'][i]}</p>\n  </article>`).join('\n')

const FAQ_HTML = `<h1>Before you visit</h1>
<main>
${[['Can I bring my dog?', 'Yes, on a lead.'], ['Is there parking?', 'There are 20 spaces behind the hall.'], ['Do I need to book?', 'Only for the evening tour.']].map(([q, a]) => `  <article class="question">\n    <h2>${q}</h2>\n    <p hidden>${a}</p>\n    <button aria-expanded="false">Show answer</button>\n  </article>`).join('\n')}
</main>`

export const CHALLENGES = [
  {
    id: 'book-swap', page: 'centered-card', level: 'Guided', title: 'Book swap notice',
    brief: 'The HTML is written for you. Style it one change at a time.',
    starter: { html: '<div class="notice">\n  <h1>Book Swap</h1>\n  <p>Bring one, take one. Sunday at 2.</p>\n  <button>Save my place</button>\n</div>' },
    tasks: [
      { css: ['body', 'margin: 0;'], do: 'Make a rule for body, and remove its margin.',
        hint: 'Margin is the space outside a box. A rule is a selector, then curly braces with the declarations inside.', read: 'centered-card/margin' },
      { css: ['body', 'background: #fde68a;'], do: 'Give the body a background of #fde68a.',
        hint: 'Stay inside the same body rule. The property has the same name as the word in the task.', read: 'centered-card/base' },
      { css: ['body', 'min-height: 100vh;'], do: 'Make the body at least as tall as the window.',
        hint: 'You want a smallest height, not a fixed one. The unit is the one that measures the viewport.', read: 'centered-card/height' },
      { css: ['body', 'display: grid;'], do: 'Make the body a grid.',
        hint: 'One property decides how a box lays out its children. Grid is one of its values.', read: 'centered-card/center' },
      { css: ['body', 'place-items: center;'], do: 'Place the items of that grid in the center.',
        hint: 'One property places the items both ways at once. Its name says exactly that.', read: 'centered-card/center' },
      { css: ['.notice', 'background: white;'], do: 'Make a rule for the notice class, and give it a white background.',
        hint: 'A class selector starts with a dot. The class name is in the HTML.', read: 'centered-card/surface' },
      { css: ['.notice', 'padding: 24px;'], do: 'Add 24px of space inside the notice.',
        hint: 'Space inside a box has a different name from space outside it.', read: 'centered-card/padding' },
      { css: ['.notice', 'border-radius: 8px;'], do: 'Round its corners by 8px.',
        hint: 'The property is about the border, and how round it is. Think of the word for half the width of a circle.', read: 'centered-card/radius' },
      { css: ['.notice', 'display: grid;'], do: 'Make the notice a grid too, so it can space its children.',
        hint: 'The same declaration you gave the body, in the notice rule.', read: 'centered-card/gap' },
      { css: ['.notice', 'gap: 12px;'], do: 'Put 12px between its children.',
        hint: 'The property is a short word for the space between two things. It goes on the parent.', read: 'centered-card/gap' },
      { css: ['h1, p', 'margin: 0;'], do: 'The spacing is still uneven. Remove the margin of the h1 and the p, in one rule.',
        hint: 'One rule can have two selectors with a comma between them.', read: 'centered-card/clear-margins' },
      { css: ['button', 'background: #92400e;'], do: 'Give the button a background of #92400e.',
        hint: 'Select the tag itself, so there is no dot this time.', read: 'centered-card/button' },
      { css: ['button', 'color: white;'], do: 'The words are hard to read now. Make them white.',
        hint: 'The color of words has its own property. It is not called text-color.', read: 'centered-card/button' },
    ],
    help: [['The page has no spare height', 'centered-card', 'height'], ['Centering', 'centered-card', 'center'], ['Even spacing', 'centered-card', 'gap']],
  },
  {
    id: 'ticket', page: 'centered-card', level: 'Brief', title: 'Workshop ticket',
    brief: 'Turn the event details into a small ticket for a pottery class. How you do it is up to you.',
    starter: { html: '<article>\n  <h1>Clay night</h1>\n  <p>Friday · 6 pm</p>\n  <button>Reserve a seat</button>\n</article>' },
    tests: TICKET_TESTS,
    help: [['Vertical space', 'centered-card', 'height'], ['Limit the width', 'centered-card', 'width'], ['Padding and width', 'centered-card', 'border-box'], ['Keyboard focus', 'centered-card', 'states']],
  },
  {
    id: 'night-market', page: 'centered-card', level: 'Match it', title: 'Night market',
    brief: 'Start from nothing and make your page look and behave like the goal. Move the mouse over its button, and reach it with the Tab key. Colors: page and title #14213d, card #fff8e7, button #c2410c.',
    target: {
      html: '<div class="card">\n  <h1>Night Market</h1>\n  <p>Lanterns, noodles and live music by the river.</p>\n  <button>Find a stall</button>\n</div>',
      css: '* { box-sizing: border-box; }\nbody { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #14213d; color: #14213d; font-family: Georgia, serif; }\n.card { width: 100%; max-width: 300px; padding: 40px; display: grid; gap: 24px; background: #fff8e7; border-radius: 32px; }\nh1, p { margin: 0; }\nbutton { padding: 14px 20px; border: 0; border-radius: 999px; background: #c2410c; color: white; font: inherit; }\nbutton:hover { background: #7c2d12; cursor: pointer; }\nbutton:focus-visible { outline: 3px solid #14213d; outline-offset: 3px; }',
      js: '',
    },
    tests: MARKET_TESTS,
    help: [['Centering', 'centered-card', 'center'], ['Corners', 'centered-card', 'radius'], ['Mouse and keyboard', 'centered-card', 'states']],
  },
  {
    id: 'reading-log', page: 'dashboard', level: 'Guided', title: 'Reading log',
    brief: 'The HTML and colors are done. You add the layout, then make the first button work, then all of them.',
    starter: {
      html: `<h1>Reading log</h1>\n<main>\n${BOOKS}\n</main>`,
      css: 'body {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #ede9fe;\n}\n\n.book {\n  background: white;\n  padding: 16px;\n  border-radius: 12px;\n}',
    },
    tasks: [
      { css: ['main', 'display: grid;'], do: 'Make main a grid.',
        hint: 'Make a rule for the main tag. It is the parent of all the books.', read: 'dashboard/columns' },
      { css: ['main', 'gap: 12px;'], do: 'Put 12px between the books.',
        hint: 'The space between children is set on the parent.', read: 'dashboard/columns' },
      { css: ['main', 'grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));'], do: 'Give it as many columns as fit, each at least 180px and sharing the space left over.',
        hint: 'Set the template for the columns of the grid. Its value is repeat( ), with auto-fit where the count goes, and minmax( ) for the smallest and largest size. One share of the space is 1fr.', read: 'dashboard/fit' },
      { css: ['main', 'align-items: start;'], do: 'Let each book keep its own height, at the top of its row.',
        hint: 'Items stretch to the height of their row unless you align them. You want them at the start.', read: 'dashboard/heights' },
      { file: 'js', add: "const button = document.querySelector('button')", do: 'In JavaScript, find the first button and store it in a variable called button.',
        hint: 'Ask the document for the first thing that matches a CSS selector. Use const for a variable that will not change.', read: 'dashboard/find' },
      { file: 'js', add: "const note = document.querySelector('p')", do: 'Find the first paragraph and store it in a variable called note.',
        hint: 'The same as the line above, with a different name and a different selector.', read: 'dashboard/find' },
      { file: 'js', add: "button.addEventListener('click', () => {", do: 'Listen for a click on the button. Leave the function empty for now.',
        hint: 'Call a method on button that adds an event listener. Give it the name of the event, then an arrow function: empty parentheses, an arrow, and curly braces.', read: 'dashboard/click' },
      { file: 'js', add: 'note.hidden = !note.hidden', do: 'Inside the function, flip whether the note is hidden. Test it: only the first button works.',
        hint: 'hidden is true or false. An exclamation mark in front means the opposite, so set it to the opposite of itself.', read: 'dashboard/toggle' },
      { file: 'js', add: "button.textContent = note.hidden ? 'Show note' : 'Hide note'", do: 'On the next line, make the button say Show note when the note is hidden, and Hide note when it is not.',
        hint: 'Set the textContent of the button. Choose between two texts with a question mark and a colon: condition ? if true : if false.', read: 'dashboard/words' },
      { file: 'js', add: "for (const book of document.querySelectorAll('.book')) {", do: 'Put all of that inside a loop that goes through every .book, and call each one book.',
        hint: 'Use for...of over everything document.querySelectorAll finds. Its opening line goes above your code, and its closing brace at the very end.', read: 'dashboard/every-card' },
      { file: 'js', add: "const button = book.querySelector('button')", do: 'Inside the loop, look for the button in this book instead of the whole page.',
        hint: 'querySelector works on any element, not only on the document. Which variable holds this book?', read: 'dashboard/every-card' },
      { file: 'js', add: "const note = book.querySelector('p')", do: 'Do the same for the note. Now every button should work.',
        hint: 'The same change, one line down.', read: 'dashboard/every-card' },
    ],
    // The loop replaces these two lines, so they count as done once the later line is there.
    replacedBy: { 4: 10, 5: 11 },
    help: [['Columns that fit', 'dashboard', 'fit'], ['Finding an element', 'dashboard', 'find'], ['Click', 'dashboard', 'click'], ['Loop', 'dashboard', 'every-card']],
  },
  {
    id: 'inventory', page: 'dashboard', level: 'Brief', title: 'Stock room',
    brief: 'Build a small dashboard with three figures for a shop: stock, orders and returns. The team needs to hide any figure while they present, so give each card its own button.',
    tests: INVENTORY_TESTS,
    help: [['Flexible columns', 'dashboard', 'fit'], ['Hide and show', 'dashboard', 'toggle'], ['Every card', 'dashboard', 'every-card']],
  },
  {
    id: 'questions', page: 'dashboard', level: 'Match it', title: 'Questions and answers',
    brief: 'Start from nothing and make your page look and behave like the goal. It uses the same ideas as the dashboard, for a different job. Colors: page #e0f2fe, cards white, text #0c4a6e.',
    target: {
      html: FAQ_HTML,
      css: '* { box-sizing: border-box; }\nbody { margin: 0; padding: 32px 24px; font-family: system-ui, sans-serif; background: #e0f2fe; color: #0c4a6e; }\nh2, p { margin: 0; }\nh2 { font-size: 18px; }\nmain { display: grid; gap: 12px; }\n.question { display: grid; gap: 12px; padding: 20px; background: white; border-radius: 12px; }\nbutton { justify-self: start; padding: 8px 14px; border: 1px solid #0369a1; border-radius: 999px; background: white; color: #0369a1; font: inherit; }\nbutton:hover { background: #e0f2fe; cursor: pointer; }',
      js: "for (const card of document.querySelectorAll('.question')) {\n  const button = card.querySelector('button')\n  const answer = card.querySelector('p')\n  button.addEventListener('click', () => {\n    answer.hidden = !answer.hidden\n    button.textContent = answer.hidden ? 'Show answer' : 'Hide answer'\n    button.setAttribute('aria-expanded', !answer.hidden)\n  })\n}",
    },
    tests: QUESTION_TESTS,
    help: [['Hide and show', 'dashboard', 'toggle'], ['Words on a button', 'dashboard', 'words'], ['Every card', 'dashboard', 'every-card'], ['Spacing', 'centered-card', 'gap']],
  },
  ...hero, ...menu, ...form, ...dialog, ...sidebar, ...table, ...theme, ...api, ...board,
  {
    id: 'newsletter', level: 'Project', title: 'Newsletter signup',
    brief: 'Help a reader join the weekly trail report. Keep this a local demo.',
    starter: { html: '<form>\n  <h1>Trail report</h1>\n  <input type="email" required>\n  <button>Subscribe</button>\n</form>' },
    checks: [
      'The email field has a visible label, and clicking the label puts the cursor in the field.',
      'The controls are stacked with even space, and the button is as wide as the field.',
      'An address that is not valid is explained in words next to the field.',
      'A valid address shows a confirmation, without sending anything or reloading the page.',
    ],
    help: [['Connect a label', 'form', 'label'], ['Space the controls', 'centered-card', 'gap'], ['Explain a problem', 'form', 'errors'], ['Handle Enter', 'form', 'submit']],
  },
  {
    id: 'studio', level: 'Project', title: 'Studio home page',
    brief: 'Design a one-page site for an independent print studio. Visitors should be able to find the next workshop quickly.',
    checks: ['There is a brand, navigation, an illustration, a headline and a booking link.', 'The navigation collapses on small screens.', 'The booking link can be reached and used with the keyboard.'],
    help: [['Responsive navigation', 'menu', 'phone'], ['Flexible type', 'hero', 'headline']],
  },
  {
    id: 'reader', level: 'Project', title: 'Community news desk',
    brief: 'Build a news reader from a blank editor. Use https://jsonplaceholder.typicode.com/posts when the reader asks for it. Give them a title search, and a way to open a story and return to the same results.',
    checks: ['A reader can tell waiting, no matches and a failed request apart, and can recover.', 'Everything works by keyboard and with very long titles.'],
    help: [['Working with a response', 'api', 'errors'], ['Opening a story', 'dialog', 'show']],
  },
  {
    id: 'planner', level: 'Project', title: 'Exhibition planner',
    brief: 'Build a workspace for ordering exhibits across two galleries. Curators must be able to move work between galleries and restore an exported running order.',
    checks: ['A curator can do all of it without a mouse.', 'Saved data that is not valid leaves the current exhibition as it was.'],
    help: [['Reordering', 'board', 'buttons'], ['Dragging', 'board', 'drop']],
  },
]

/** The sidebar: a topic for each page of the reference, then the projects. */
export const TOPICS = [
  { id: 'centered-card', title: 'A card in the middle' },
  { id: 'dashboard', title: 'A dashboard of cards' },
  { id: 'hero', title: 'Landing page' },
  { id: 'menu', title: 'Top menu' },
  { id: 'form', title: 'Forms' },
  { id: 'dialog', title: 'Popups and messages' },
  { id: 'sidebar', title: 'App with a sidebar' },
  { id: 'table', title: 'Tables and filters' },
  { id: 'theme', title: 'Themes and motion' },
  { id: 'api', title: 'Data from a server' },
  { id: 'board', title: 'Drag and drop' },
  { id: 'projects', title: 'Bigger projects' },
].map(topic => ({ ...topic, challenges: CHALLENGES.filter(challenge => (challenge.page ?? 'projects') === topic.id) }))
