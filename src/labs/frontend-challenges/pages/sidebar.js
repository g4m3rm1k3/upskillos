const LAYOUT = { text: 'On a wide screen: a bar across the top, the menu on the left, and the list on the right.', at: [1000], run: t => {
  const [bar, menu, list] = ['header', 'nav', 'main'].map(name => t.one(name).getBoundingClientRect())
  if (bar.width < innerWidth - 2) return 'The header does not go across the whole window.'
  if (menu.top < bar.bottom - 1 || list.top < bar.bottom - 1) return 'The menu and the list are not both below the header.'
  if (menu.right > list.left + 1) return 'The menu is not to the left of the list.'
  return menu.width < list.width / 2 || 'The menu takes too much space.'
} }
const SCROLLS = { text: 'Only the list scrolls. The page itself is exactly as tall as the window.', at: [1000, 360], run: t => {
  const list = t.one('main')
  const rows = t.all('main li')
  if (rows.length < 20) return 'Put at least 20 rows in the list.'
  for (let i = 0; i < 40; i++) rows[0].after(rows[0].cloneNode(true)) // enough for a tall window
  if (document.documentElement.scrollHeight > innerHeight + 2) return `In a window ${innerWidth}px wide, the whole page scrolls.`
  const box = [list, ...list.querySelectorAll('*')].find(item => item.scrollHeight > item.clientHeight + 20 && /auto|scroll/.test(t.css(item).overflowY))
  return Boolean(box) || 'The list does not scroll. The last rows cannot be reached.'
} }
const ON_TOP = { text: 'On a phone the menu is above the list, and the list still gets most of the height.', at: [360], run: t => {
  const [menu, list] = ['nav', 'main'].map(name => t.one(name).getBoundingClientRect())
  if (menu.bottom > list.top + 1) return 'The menu is not above the list.'
  if (!t.all('nav a').every(link => t.shown(link) && link.getBoundingClientRect().bottom <= list.top + 1)) return 'Some links in the menu cannot be seen.'
  return list.height > innerHeight / 2 || 'The list gets less than half of the window.'
} }
const CURRENT = { text: 'One link says that it is the current page, and it looks different from the others.', run: t => {
  const links = t.all('nav a')
  const now = links.filter(link => link.getAttribute('aria-current') === 'page')
  if (now.length !== 1) return `Found ${now.length} links with aria-current="page".`
  const look = link => { const style = t.css(link); return [style.backgroundColor, style.color, style.fontWeight, style.borderLeftWidth].join() }
  return look(now[0]) !== look(links.find(link => link !== now[0])) || 'It looks the same as the others.'
} }

export default [
  {
    id: 'mailbox', page: 'sidebar', level: 'Guided', title: 'Mailbox',
    brief: 'The letters are made for you. Build the shape of the app around them.',
    starter: {
      html: '<header>Mailbox</header>\n<nav>\n  <a href="#in">Inbox</a>\n  <a href="#sent">Sent</a>\n</nav>\n<main>\n  <ul>\n  </ul>\n</main>',
      css: '* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  background: #ede9fe;\n}\n\nheader {\n  padding: 16px;\n  color: white;\n  background: #4c1d95;\n}\n\nnav, main {\n  padding: 16px;\n}\n\na {\n  display: block;\n  padding: 8px;\n}',
      js: "const list = document.querySelector('ul')",
    },
    tasks: [
      { file: 'js', add: 'for (let i = 1; i <= 30; i++) {', do: 'Below the first line, start a loop that counts from 1 to 30 with a variable called i.', hint: 'Three parts with semicolons between them: where to start, how long to go on, and what to add each time.', read: 'sidebar/rows' },
      { file: 'js', add: "const row = document.createElement('li')", do: 'Inside, make a new li and call it row.', hint: 'The document can create an element. Give it the name of the tag.', read: 'sidebar/rows' },
      { file: 'js', add: "row.textContent = 'Letter ' + i", do: "Give it the words 'Letter ' and the number.", hint: 'Join a text and a number with a plus. Mind the space after Letter.', read: 'sidebar/rows' },
      { file: 'js', add: 'list.append(row)', do: 'Put it at the end of the list.', hint: 'It is a method of the parent, and the child goes in the brackets.', read: 'sidebar/rows' },
      { css: ['body', 'display: grid;'], do: 'Let the body arrange the three areas.', hint: 'The body is the parent here.', read: 'sidebar/columns' },
      { css: ['body', 'grid-template-columns: 150px 1fr;'], do: 'Make two columns: one of 150px, and one that takes the rest.', hint: 'The same property as for the cards in the dashboard. A share of what is left is 1fr.', read: 'sidebar/columns' },
      { css: ['header', 'grid-column: 1 / -1;'], do: 'Stretch the header from the first grid line to the last.', hint: 'Lines are counted from 1, and the last one is -1. A slash goes between them.', read: 'sidebar/columns' },
      { css: ['body', 'height: 100vh;'], do: 'Make the body exactly as tall as the window.', hint: 'Not the smallest height this time, just the height.', read: 'sidebar/fill' },
      { css: ['body', 'grid-template-rows: auto 1fr;'], do: 'Make two rows: one as tall as its content, and one that takes the rest.', hint: 'Like the columns, but for rows. "As tall as its content" is a word of four letters.', read: 'sidebar/fill' },
      { css: ['main', 'overflow: auto;'], do: 'Let main scroll when its content does not fit.', hint: 'The property is about what flows over the edge.', read: 'sidebar/scroll' },
      { css: ['main', 'background: white;'], do: 'Give main a white background.', hint: 'You have done this many times.', read: 'sidebar/look' },
      { file: 'html', add: 'aria-current="page"', do: 'In the HTML, mark the Inbox link as the page you are on.', hint: 'It is an aria attribute with the word current in it. Its value is page.', read: 'sidebar/current' },
      { css: ['[aria-current="page"]', 'background: white;'], do: 'Use that attribute to give the link a white background.', hint: 'The whole attribute goes between square brackets, with its value.', read: 'sidebar/current' },
    ],
    help: [['Columns', 'sidebar', 'columns'], ['Fill the window', 'sidebar', 'fill'], ['Scroll', 'sidebar', 'scroll']],
  },
  {
    id: 'recipe-box', page: 'sidebar', level: 'Brief', title: 'Recipe box',
    brief: 'Make an app for recipes: a bar on top, a menu with at least two kinds of food, and a long list. Let JavaScript write the rows. On a phone (up to 600px), the menu goes above the list.',
    tests: [LAYOUT, SCROLLS, ON_TOP, CURRENT],
    help: [['Rows', 'sidebar', 'rows'], ['Columns', 'sidebar', 'columns'], ['Scroll', 'sidebar', 'scroll'], ['Phone', 'sidebar', 'phone']],
  },
  {
    id: 'night-radio', page: 'sidebar', level: 'Match it', title: 'Night radio',
    brief: 'Start from nothing and match the goal on Phone and Desktop. There are 40 songs. Colors: bar #18181b, menu #27272a, list #3f3f46, words #fafafa, current link #f59e0b with dark words.',
    target: {
      html: '<header>Night Radio</header>\n<nav>\n  <a href="#songs" aria-current="page">Songs</a>\n  <a href="#shows">Shows</a>\n  <a href="#voices">Voices</a>\n</nav>\n<main tabindex="0" aria-label="Songs">\n  <ul>\n  </ul>\n</main>',
      css: '* { box-sizing: border-box; }\nbody { margin: 0; height: 100vh; display: grid; grid-template-columns: 180px 1fr; grid-template-rows: auto 1fr; font-family: system-ui, sans-serif; color: #fafafa; }\nheader { grid-column: 1 / -1; padding: 16px 20px; background: #18181b; font-weight: 700; }\nnav { padding: 12px; background: #27272a; overflow: auto; }\nmain { padding: 0 20px; background: #3f3f46; overflow: auto; }\na { display: block; padding: 10px 12px; border-radius: 8px; color: #fafafa; text-decoration: none; }\n[aria-current="page"] { background: #f59e0b; color: #18181b; font-weight: 700; }\nul { margin: 0; padding: 0; list-style: none; }\nli { padding: 14px 0; border-bottom: 1px solid #71717a; }\n:focus-visible { outline: 3px solid #fafafa; outline-offset: -3px; }\n@media (max-width: 600px) {\n  body { grid-template-columns: 1fr; grid-template-rows: auto auto 1fr; }\n  nav { display: flex; }\n}',
      js: "const list = document.querySelector('ul')\nfor (let i = 1; i <= 40; i++) {\n  const row = document.createElement('li')\n  row.textContent = 'Song ' + i\n  list.append(row)\n}",
    },
    tests: [
      { text: 'It has the same words and colors.', run: t => {
        if (t.all('nav a').map(a => a.textContent.trim().toLowerCase()).join() !== 'songs,shows,voices') return 'The links are different.'
        if (t.all('main li').length !== 40) return `There are ${t.all('main li').length} rows. The goal has 40.`
        for (const [name, color] of [['header', [24, 24, 27]], ['nav', [39, 39, 42]], ['main', [63, 63, 70]], ['[aria-current]', [245, 158, 11]]]) if (t.apart(t.rgb(t.css(t.one(name)).backgroundColor), color) > 14) return `${name} has a different color.`
        return t.css(t.one('main li')).listStyleType === 'none' || t.css(t.one('main ul, main ol')).listStyleType === 'none' || 'The rows still have dots.'
      } },
      LAYOUT, SCROLLS, ON_TOP, CURRENT,
    ],
    help: [['Look', 'sidebar', 'look'], ['Fill the window', 'sidebar', 'fill'], ['Current page', 'sidebar', 'current'], ['Phone', 'sidebar', 'phone']],
  },
]
