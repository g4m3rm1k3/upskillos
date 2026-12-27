const WIDE = { text: 'On a wide screen the links are in one row with the name, and there is no menu button.', at: [1000], run: t => {
  const links = t.all('nav a')
  if (links.length < 3) return `Found ${links.length} links inside a nav. There should be three.`
  if (!links.every(t.shown)) return 'Some links are hidden.'
  const middle = item => { const box = item.getBoundingClientRect(); return box.top + box.height / 2 }
  if (links.some(link => Math.abs(middle(link) - middle(links[0])) > 6)) return 'The links are not in one row.'
  if (Math.abs(middle(links[0]) - middle(t.one('header'))) > 12) return 'The links are not level with the rest of the bar.'
  return !t.shown(t.one('button')) || 'The menu button is showing.'
} }
const NARROW = { text: 'On a phone the button opens the links and closes them again.', at: [360], run: async t => {
  const button = t.one('button')
  const open = () => t.all('nav a').every(t.shown)
  if (!t.shown(button)) return 'The menu button is not showing.'
  if (t.all('nav a').some(t.shown)) return 'The links are open from the start.'
  await t.press(button)
  if (!open()) return 'Pressing the button does not show the links.'
  if (t.scrollsSideways()) return 'With the menu open, the page scrolls sideways.'
  await t.press(button)
  return !t.all('nav a').some(t.shown) || 'Pressing it again does not close the menu.'
} }
const SPOKEN = { text: 'aria-expanded on the button says "false" when the menu is closed and "true" when it is open.', at: [360], run: async t => {
  const button = t.one('button')
  const now = () => button.getAttribute('aria-expanded')
  if (now() !== 'false') return `At the start it says "${now()}".`
  await t.press(button)
  if (now() !== 'true') return `With the menu open it says "${now()}".`
  await t.press(button)
  return now() === 'false' || `After closing it says "${now()}".`
} }

export default [
  {
    id: 'cafe-menu', page: 'menu', level: 'Guided', title: 'Café top bar',
    brief: 'The bar has its colors, and everything is in a pile. Put it in a row, then make it fold on a phone. Use Phone and Desktop above the preview.',
    starter: {
      html: '<header>\n  <strong>Blue Door Café</strong>\n  <button aria-expanded="false">☰ Menu</button>\n  <nav>\n    <a href="#drinks">Drinks</a>\n    <a href="#cakes">Cakes</a>\n    <a href="#find">Find us</a>\n  </nav>\n</header>\n<h1 id="drinks">Drinks</h1>\n<h1 id="cakes">Cakes</h1>\n<h1 id="find">Find us</h1>',
      css: '* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  color: #1e3a5f;\n}\n\nh1 {\n  padding: 0 20px;\n}\n\na {\n  color: white;\n}\n\nheader {\n  padding: 16px 20px;\n  color: white;\n  background: #1e3a5f;\n}',
    },
    tasks: [
      { css: ['header', 'display: flex;'], do: 'Put the children of the header in a row.', hint: 'There are two values for arranging children. This one is for a single line of things.', read: 'menu/row' },
      { css: ['header', 'justify-content: space-between;'], do: 'Put the spare room between them.', hint: 'The property works along the row. The value says where the space goes.', read: 'menu/row' },
      { css: ['header', 'align-items: center;'], do: 'Line them up on their middles.', hint: 'The property works across the row, and it is about the items.', read: 'menu/row' },
      { css: ['nav', 'display: flex;'], do: 'The links need a row of their own. Do the same for nav.', hint: 'The same declaration as for the header.', read: 'menu/row' },
      { css: ['nav', 'gap: 16px;'], do: 'Put 16px between the links.', hint: 'It goes on the parent of the links.', read: 'menu/row' },
      { css: ['button', 'display: none;'], do: 'Take the button off the page for now.', hint: 'The same property that makes a row. The value is the word for "not at all".', read: 'menu/phone' },
      { file: 'css', add: '@media (max-width: 600px) {', do: 'At the end, start a block of rules for windows up to 600px wide.', hint: 'It starts with an @ and the word media. The condition goes in brackets, then curly braces.', read: 'menu/phone' },
      { file: 'css', add: 'button { display: block; }', do: 'Inside it, show the button again, as a block.', hint: 'A whole rule goes inside the media block: a selector, and one declaration in curly braces.', read: 'menu/phone' },
      { file: 'css', add: 'nav:not(.open) { display: none; }', do: 'Below that, still inside, hide a nav that does not have the class open.', hint: 'There is a pseudo-class that means "not". It takes a selector in brackets, and there is no space before it.', read: 'menu/open' },
      { file: 'js', add: "const button = document.querySelector('button')", do: 'In JavaScript, find the button and call it button.', hint: 'Ask the document for the first match.', read: 'menu/open' },
      { file: 'js', add: "const nav = document.querySelector('nav')", do: 'Find the nav and call it nav.', hint: 'The same line with another name and another selector.', read: 'menu/open' },
      { file: 'js', add: "button.addEventListener('click', () => {", do: 'Listen for a click on the button.', hint: 'Hand over the name of the event and an arrow function.', read: 'menu/open' },
      { file: 'js', add: "nav.classList.toggle('open')", do: 'Inside, put the class open on the nav, or take it off if it is there. Then try it on Phone.', hint: 'The classes of an element are in classList. One of its methods does both jobs.', read: 'menu/open' },
      { file: 'js', add: "button.setAttribute('aria-expanded', nav.classList.contains('open'))", do: 'On the next line, set aria-expanded on the button to whether the nav contains the class open.', hint: 'One method sets an attribute: it takes a name and a value. The value is a question to classList.', read: 'menu/announce' },
    ],
    help: [['Rows', 'menu', 'row'], ['Phone', 'menu', 'phone'], ['Open and close', 'menu', 'open']],
  },
  {
    id: 'museum-bar', page: 'menu', level: 'Brief', title: 'Museum top bar',
    brief: 'A small museum needs a bar with its name and three links: Today, Tickets and Contact. On a phone (up to 600px), the links go behind a button.',
    tests: [WIDE, NARROW, SPOKEN],
    help: [['Rows', 'menu', 'row'], ['Phone', 'menu', 'phone'], ['Open and close', 'menu', 'open'], ['Screen readers', 'menu', 'announce']],
  },
  {
    id: 'harbor', page: 'menu', level: 'Match it', title: 'Harbor swimming club',
    brief: 'Start from nothing and match the goal on Phone and on Desktop. The layout changes at 600px. Colors: bar #0f766e with white words, page #f0fdfa, text #134e4a.',
    target: {
      html: '<header>\n  <strong>Harbor Swimmers</strong>\n  <button aria-expanded="false">☰ Menu</button>\n  <nav>\n    <a href="#times">Times</a>\n    <a href="#water">Water today</a>\n    <a href="#join">Join</a>\n  </nav>\n</header>\n<main>\n  <h1 id="times">Every morning at six</h1>\n  <p id="water">The water is 14 degrees.</p>\n  <p id="join">Bring a towel. That is all.</p>\n</main>',
      css: '* { box-sizing: border-box; }\nbody { margin: 0; font-family: system-ui, sans-serif; color: #134e4a; background: #f0fdfa; }\nheader { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; color: white; background: #0f766e; }\nmain { padding: 24px; }\nnav { display: flex; gap: 20px; }\na { color: white; text-decoration: none; }\na:hover { text-decoration: underline; }\nbutton { display: none; padding: 8px 14px; border: 1px solid white; border-radius: 8px; font: inherit; color: white; background: transparent; }\n@media (max-width: 600px) {\n  header { flex-wrap: wrap; }\n  button { display: block; }\n  nav { width: 100%; flex-direction: column; padding-top: 16px; }\n  nav:not(.open) { display: none; }\n}',
      js: "const button = document.querySelector('button')\nconst nav = document.querySelector('nav')\nbutton.addEventListener('click', () => {\n  nav.classList.toggle('open')\n  button.setAttribute('aria-expanded', nav.classList.contains('open'))\n})",
    },
    tests: [
      { text: 'It has the same words and colors.', at: [1000], run: t => {
        if (!/harbor swimmers/i.test(t.one('header').textContent)) return 'The name in the bar is different.'
        if (t.all('nav a').map(a => a.textContent.trim().toLowerCase()).join() !== 'times,water today,join') return 'The links say something different.'
        if (t.apart(t.rgb(t.css(t.one('header')).backgroundColor), [15, 118, 110]) > 25) return 'The bar is a different color.'
        return t.apart(t.pageColor(), [240, 253, 250]) <= 12 || 'The page is a different color.'
      } },
      WIDE, NARROW,
      { text: 'On a phone, the open links are one above the other, below the name.', at: [360], run: async t => {
        await t.press(t.one('button'))
        const tops = t.all('nav a').map(a => Math.round(a.getBoundingClientRect().top))
        if (new Set(tops).size !== tops.length) return 'Some links share a line.'
        return tops[0] >= t.one('strong, header > *').getBoundingClientRect().bottom - 1 || 'The links are beside the name.'
      } },
      SPOKEN,
    ],
    help: [['Rows', 'menu', 'row'], ['Links', 'menu', 'links'], ['Phone', 'menu', 'phone'], ['Open and close', 'menu', 'open']],
  },
]
