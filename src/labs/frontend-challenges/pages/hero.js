const PICTURE = '<svg viewBox="0 0 400 220" role="img" aria-label="A lighthouse at night">\n    <rect width="400" height="220" fill="#1e3a5f" />\n    <path d="M180 200 L190 70 H210 L220 200 Z" fill="#f8fafc" />\n    <circle cx="200" cy="58" r="14" fill="#fbbf24" />\n    <rect y="196" width="400" height="24" fill="#0f2440" />\n  </svg>'

const FLUID = { text: 'The headline is big on a wide screen, smaller on a phone, and never tiny.', at: [360, 1200], run: t => {
  const size = parseFloat(t.css(t.one('h1')).fontSize)
  if (innerWidth < 500) return (size >= 28 && size <= 48) || `On a phone the headline is ${Math.round(size)}px. Between 28 and 48 is good.`
  return size >= 56 || `On a wide screen the headline is only ${Math.round(size)}px. It should be at least 56.`
} }
const SIDES = { text: 'The picture and the words are side by side on a wide screen, and one above the other on a phone.', at: [360, 1200], run: t => {
  const [picture, title] = [t.one('svg, img'), t.one('h1')].map(item => item.getBoundingClientRect())
  if (t.scrollsSideways()) return `In a window ${innerWidth}px wide, the page scrolls sideways.`
  const beside = picture.right <= title.left + 1 || title.right <= picture.left + 1
  if (innerWidth < 500) return !beside || 'On a phone they are still side by side.'
  return beside || 'On a wide screen they are not side by side.'
} }

export default [
  {
    id: 'bakery', page: 'hero', level: 'Guided', title: 'Village bakery',
    brief: 'The words are written, and the page has its colors. Make it look like a first screen.',
    starter: {
      html: '<main>\n  <h1>Bread that wakes up early.</h1>\n  <p>We bake through the night, so it is still warm when you walk in at seven.</p>\n  <a href="#shop">Find the shop</a>\n</main>\n<p id="shop">12 Mill Lane, next to the bridge.</p>',
      css: '* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  padding: 32px;\n  font-family: system-ui, sans-serif;\n  color: #3b2414;\n  background: #fdf0dc;\n}',
    },
    tasks: [
      { css: ['h1', 'font-size: clamp(32px, 8vw, 80px);'], do: 'Give the headline a size of 8vw, but never smaller than 32px or bigger than 80px.', hint: 'One function takes all three: the smallest, the one you would like, and the biggest.', read: 'hero/headline' },
      { css: ['h1', 'line-height: 1.1;'], do: 'Bring its lines closer together, to 1.1 times the letters.', hint: 'The property is about the height of a line. It takes a number without a unit.', read: 'hero/headline' },
      { css: ['h1', 'margin: 0;'], do: 'Remove the margin of the headline.', hint: 'You have done this one before. The value needs no unit.', read: 'hero/headline' },
      { css: ['main', 'display: grid;'], do: 'Let main arrange its children.', hint: 'The same declaration as in the dashboard.', read: 'hero/space' },
      { css: ['main', 'gap: 20px;'], do: 'Put 20px between them.', hint: 'It goes on the parent, not on the children.', read: 'hero/space' },
      { css: ['p', 'max-width: 45ch;'], do: 'Stop the text at about 45 characters on a line.', hint: 'A limit on the width, in the unit that is as wide as a 0.', read: 'hero/text' },
      { css: ['a', 'background: #9a3412;'], do: 'Give the link a background of #9a3412.', hint: 'Select the link by its tag. It is only one letter.', read: 'hero/action' },
      { css: ['a', 'color: white;'], do: 'Make its words white.', hint: 'The property for text has a very short name.', read: 'hero/action' },
      { css: ['a', 'padding: 14px 24px;'], do: 'Add 14px of space above and below its words, and 24px at the sides.', hint: 'Two values in one declaration: first up and down, then the sides.', read: 'hero/action' },
      { css: ['a', 'justify-self: start;'], do: 'It is as wide as the page. Keep it at the start of its row, at its own width.', hint: 'It is about one child placing itself, so the property ends in self.', read: 'hero/action' },
      { css: ['a', 'border-radius: 999px;'], do: 'Turn it into a pill, with a radius of 999px.', hint: 'The same property you round every corner with.', read: 'hero/action' },
    ],
    help: [['Headline', 'hero', 'headline'], ['Call to action', 'hero', 'action']],
  },
  {
    id: 'choir', page: 'hero', level: 'Brief', title: 'A choir looks for singers',
    brief: 'Make the first screen for a choir that wants new members: a headline, one sentence, a drawing, and one link that people cannot miss. Write the words yourself.',
    tests: [
      { text: 'There is one h1, a sentence of at least 40 characters, a picture with a description, and a link that goes somewhere.', run: t => {
        if (t.all('h1').length !== 1) return `Found ${t.all('h1').length} h1 headings.`
        if (!t.all('p').some(p => p.textContent.trim().length >= 40)) return 'There is no paragraph that long.'
        const picture = t.one('svg, img')
        if (!(picture.getAttribute('aria-label') || picture.getAttribute('alt') || picture.querySelector('title'))) return 'The picture has no description. Use aria-label on an svg, or alt on an img.'
        return Boolean(t.one('a').getAttribute('href')) || 'The link has no href, so it is not a link.'
      } },
      FLUID, SIDES,
      { text: 'The link stands out from the page, its words are easy to read, and it is at least 40px high.', run: t => {
        const link = t.one('a')
        const back = t.rgb(t.css(link).backgroundColor)
        if (t.contrast(back, t.pageColor()) < 3) return 'The link does not stand out from the page.'
        if (t.contrast(back, t.rgb(t.css(link).color)) < 4.5) return 'The words on the link are hard to read.'
        return link.getBoundingClientRect().height >= 40 || `It is only ${Math.round(link.getBoundingClientRect().height)}px high.`
      } },
    ],
    help: [['Headline', 'hero', 'headline'], ['Drawing', 'hero', 'picture'], ['Side by side', 'hero', 'beside'], ['Call to action', 'hero', 'action']],
  },
  {
    id: 'lighthouse', page: 'hero', level: 'Match it', title: 'Sleep in a lighthouse',
    brief: 'Start from nothing and match the goal. Choose Phone and Desktop on both. Your drawing can be simpler. Colors: page #0b1b33, words #f8fafc, link #fbbf24 with dark words.',
    target: {
      html: `<main>\n  ${PICTURE}\n  <div class="words">\n    <h1>Sleep in a lighthouse.</h1>\n    <p>Two beds, one lamp, and the sea on every side. Open from May to September.</p>\n    <a href="#book">Choose a night</a>\n  </div>\n</main>\n<p id="book">Write to the keeper to book.</p>`,
      css: '* { box-sizing: border-box; }\nbody { margin: 0; padding: 32px; font-family: Georgia, serif; color: #f8fafc; background: #0b1b33; }\nmain { display: grid; gap: 32px; }\nsvg { border-radius: 20px; }\n.words { display: grid; gap: 20px; }\nh1 { margin: 0; font-size: clamp(36px, 6vw, 72px); line-height: 1.05; }\n.words p { margin: 0; font-size: 18px; line-height: 1.6; max-width: 40ch; }\na { justify-self: start; padding: 14px 24px; border-radius: 999px; background: #fbbf24; color: #0b1b33; font-weight: 700; text-decoration: none; }\na:hover { background: #fde68a; }\n@media (min-width: 800px) {\n  main { grid-template-columns: 1fr 1fr; align-items: center; }\n}',
      js: '',
    },
    tests: [
      { text: 'It has the same words and colors.', run: t => {
        if (!/sleep in a lighthouse/i.test(t.one('h1').textContent)) return 'The headline is different.'
        if (!/choose a night/i.test(t.one('a').textContent)) return 'The link says something different.'
        if (t.apart(t.pageColor(), [11, 27, 51]) > 25) return 'The page is a different color.'
        return t.apart(t.rgb(t.css(t.one('a')).backgroundColor), [251, 191, 36]) <= 30 || 'The link is a different color.'
      } },
      FLUID, SIDES,
      { text: 'The link is a pill, only as wide as its words, and changes color under the mouse.', run: t => {
        const link = t.one('a')
        const box = link.getBoundingClientRect()
        if (parseFloat(t.css(link).borderTopLeftRadius) < box.height / 2 - 2) return 'The ends are not fully round.'
        if (box.width > 260) return `It is ${Math.round(box.width)}px wide.`
        return t.stateRules(link, 'hover').some(style => style.backgroundColor) || 'There is no :hover rule that changes its background.'
      } },
    ],
    help: [['Headline', 'hero', 'headline'], ['Drawing', 'hero', 'picture'], ['Side by side', 'hero', 'beside'], ['Call to action', 'hero', 'action']],
  },
]
