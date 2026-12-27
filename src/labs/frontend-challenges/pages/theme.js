const SWITCHES = { text: 'The button changes the page from light to dark, and back.', run: async t => {
  const button = t.one('button')
  const light = () => t.light(t.pageColor())
  await t.pause(80)
  if (button.getAttribute('aria-pressed') === 'true') await t.press(button)
  await t.pause(700)
  const day = light()
  if (day < 0.4) return 'The page is not light to begin with.'
  await t.press(button)
  await t.pause(700)
  if (light() > 0.15) return 'After pressing the button the page is not dark.'
  await t.press(button)
  await t.pause(700)
  return Math.abs(light() - day) < 0.02 || 'Pressing it again does not bring the first colors back.'
} }
const READS = { text: 'The title, the text and the button are easy to read in both themes.', run: async t => {
  const button = t.one('button')
  for (const name of ['first', 'second']) {
    await t.pause(700)
    for (const item of [t.one('h1'), t.one('p')]) if (t.contrast(t.rgb(t.css(item).color), t.pageColor()) < 4.5) return `In the ${name} theme, the ${item.tagName.toLowerCase()} is hard to read.`
    if (t.contrast(t.rgb(t.css(button).color), t.rgb(t.css(button).backgroundColor)) < 4.5) return `In the ${name} theme, the words on the button are hard to read.`
    await t.press(button)
  }
  return true
} }
const NAMED = { text: 'The colors are variables, and the second theme only changes their values.', run: t => {
  const rules = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).filter(rule => rule.selectorText)
  const names = {}
  for (const rule of rules) for (const name of rule.style) if (name.startsWith('--')) (names[rule.selectorText] ??= new Set()).add(name)
  const sets = Object.values(names).filter(set => set.size >= 2)
  if (!sets.length) return 'There is no rule with two or more variables in it.'
  if (sets.length < 2) return 'Only one set of variables. The second theme needs its own values.'
  return rules.filter(rule => rule.cssText.includes('var(--')).length >= 2 || 'The variables are hardly used. Read them with var( ).'
} }
const PRESSED = { text: 'aria-pressed on the button says whether the second theme is on.', run: async t => {
  const button = t.one('button')
  const now = () => button.getAttribute('aria-pressed')
  const before = now()
  if (!['true', 'false'].includes(before)) return 'The button has no aria-pressed with "true" or "false".'
  await t.press(button)
  if (now() === before || !['true', 'false'].includes(now())) return `After pressing it says "${now()}".`
  await t.press(button)
  return now() === before || 'It does not change back.'
} }
const CALM = { text: 'The change is soft, and there is no movement for people who asked for less.', run: t => {
  if (![document.body, document.documentElement].some(item => t.css(item).transitionDuration.split(',').some(time => parseFloat(time) > 0)) && !matchMedia('(prefers-reduced-motion: reduce)').matches) return 'The page changes at once. Give the body a transition.'
  const media = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).filter(rule => rule.media?.mediaText.includes('prefers-reduced-motion'))
  return media.some(rule => rule.cssRules.length) || 'There is no media query for prefers-reduced-motion with a rule in it.'
} }

export default [
  {
    id: 'reading-lamp', page: 'theme', level: 'Guided', title: 'Reading lamp',
    brief: 'This page has two colors, each written twice. Give them names, then switch them.',
    starter: {
      html: '<h1>Chapter one</h1>\n<p>The house was quiet, and the lamp was still on.</p>\n<button aria-pressed="false">Lamp off</button>',
      css: 'body {\n  margin: 0;\n  padding: 32px;\n  font-family: Georgia, serif;\n  color: #1c1917;\n  background: #fef3c7;\n}\n\nbutton {\n  padding: 10px 16px;\n  border: 0;\n  border-radius: 8px;\n  font: inherit;\n  color: #fef3c7;\n  background: #1c1917;\n}',
    },
    tasks: [
      { css: [':root', '--paper: #fef3c7;'], do: 'Make a rule for the root of the page, with a variable called paper and the value #fef3c7.', hint: 'The root has its own pseudo-class. A variable starts with two dashes.', read: 'theme/variables' },
      { css: [':root', '--ink: #1c1917;'], do: 'In the same rule, make a variable called ink with the value #1c1917.', hint: 'The same shape, with another name.', read: 'theme/variables' },
      { css: ['body', 'background: var(--paper);'], do: 'Use paper for the background of the body.', hint: 'You read a variable with a function of three letters.', read: 'theme/variables' },
      { css: ['body', 'color: var(--ink);'], do: 'Use ink for the text of the body.', hint: 'The same function, with the other name.', read: 'theme/variables' },
      { css: ['button', 'background: var(--ink);'], do: 'The button is the other way round. Use ink for its background.', hint: 'Change the value that is there. Nothing on the page should change.', read: 'theme/variables' },
      { css: ['button', 'color: var(--paper);'], do: 'And paper for its words.', hint: 'Again, nothing should change.', read: 'theme/variables' },
      { css: [':root.off', '--paper: #1c1917;'], do: 'Make a rule for the root when it has the class off, and set paper to #1c1917.', hint: 'One element with a pseudo-class and a class: no space between them.', read: 'theme/night' },
      { css: [':root.off', '--ink: #fef3c7;'], do: 'There, set ink to #fef3c7.', hint: 'The two colors swap places.', read: 'theme/night' },
      { css: ['body', 'transition: background-color 0.5s, color 0.5s;'], do: 'Let the background color and the color of the body take 0.5 seconds to change, in that order.', hint: 'One property, two parts with a comma. Each part is the name of a property and a time.', read: 'theme/motion' },
      { file: 'js', add: "const button = document.querySelector('button')", do: 'Find the button and call it button.', hint: 'As always.', read: 'theme/switch' },
      { file: 'js', add: "button.addEventListener('click', () => {", do: 'Listen for a click on it.', hint: 'As in the dashboard.', read: 'theme/switch' },
      { file: 'js', add: "const isOff = document.documentElement.classList.toggle('off')", do: 'Inside, toggle the class off on the html element, and keep the answer in a variable called isOff.', hint: 'The document has a property for the html element. toggle gives back true or false.', read: 'theme/announce' },
      { file: 'js', add: "button.setAttribute('aria-pressed', isOff)", do: 'Put that answer in the aria-pressed attribute of the button.', hint: 'Without quotes around the variable, or it is only a word.', read: 'theme/announce' },
    ],
    help: [['Variables', 'theme', 'variables'], ['Second theme', 'theme', 'night'], ['Switch', 'theme', 'switch']],
  },
  {
    id: 'star-club', page: 'theme', level: 'Brief', title: 'Star-gazing club',
    brief: 'People read this page outside at night. Give it a title, a line of text and a button that switches to dark colors. The page should start light, unless the device is set to dark.',
    tests: [NAMED, SWITCHES, READS, PRESSED, CALM],
    help: [['Variables', 'theme', 'variables'], ['Second theme', 'theme', 'night'], ['Switch', 'theme', 'switch'], ['Soft change', 'theme', 'motion'], ['Less motion', 'theme', 'reduce']],
  },
  {
    id: 'tide-clock', page: 'theme', level: 'Match it', title: 'Tide clock',
    brief: 'Start from nothing and match both themes of the goal. Light: page #ecfeff, text #164e63, accent #0e7490. Dark: page #083344, text #ecfeff, accent #67e8f9. The accent is for the title and the button.',
    target: {
      html: '<h1>High tide at 4:12</h1>\n<p>The path to the island is under water until six.</p>\n<button aria-pressed="false">Night colors</button>',
      css: ':root { --paper: #ecfeff; --ink: #164e63; --accent: #0e7490; }\n:root.night { --paper: #083344; --ink: #ecfeff; --accent: #67e8f9; }\nbody { margin: 0; padding: 40px 32px; font-family: system-ui, sans-serif; color: var(--ink); background: var(--paper); transition: background-color 0.4s, color 0.4s; }\nh1 { color: var(--accent); }\nbutton { margin-top: 8px; padding: 12px 20px; border: 0; border-radius: 999px; font: inherit; color: var(--paper); background: var(--accent); transition: transform 0.2s; }\nbutton:hover { transform: translateY(-3px); }\n@media (prefers-reduced-motion: reduce) {\n  body, button { transition: none; }\n  button:hover { transform: none; }\n}',
      js: "const button = document.querySelector('button')\nbutton.addEventListener('click', () => {\n  const isNight = document.documentElement.classList.toggle('night')\n  button.setAttribute('aria-pressed', isNight)\n})",
    },
    tests: [
      { text: 'Both themes have the same colors as the goal.', run: async t => {
        const button = t.one('button')
        const themes = [['light', [236, 254, 255], [22, 78, 99], [14, 116, 144]], ['dark', [8, 51, 68], [236, 254, 255], [103, 232, 249]]]
        for (const [name, paper, ink, accent] of themes) {
          await t.pause(700)
          if (t.apart(t.pageColor(), paper) > 12) return `The page has a different color in the ${name} theme.`
          if (t.apart(t.rgb(t.css(t.one('p')).color), ink) > 12) return `The text has a different color in the ${name} theme.`
          if (t.apart(t.rgb(t.css(t.one('h1')).color), accent) > 12) return `The title has a different color in the ${name} theme.`
          if (t.apart(t.rgb(t.css(button).backgroundColor), accent) > 12) return `The button has a different color in the ${name} theme.`
          await t.press(button)
        }
        return true
      } },
      NAMED, SWITCHES, PRESSED, CALM,
      { text: 'The button lifts a little under the mouse.', run: t => t.stateRules(t.one('button'), 'hover').some(style => /translate|matrix/.test(style.transform) || (style.translate && style.translate !== 'none')) || 'There is no :hover rule that moves it.' },
    ],
    help: [['Variables', 'theme', 'variables'], ['Switch', 'theme', 'switch'], ['Motion', 'theme', 'motion'], ['Less motion', 'theme', 'reduce']],
  },
]
