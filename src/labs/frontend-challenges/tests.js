// Tests for the learner's real page. Each one runs inside a hidden preview frame, once for every width in
// `at`, and returns true, or a sentence saying what is wrong. A test is sent to the frame as text, so it can
// use only `t`, the tools in runTests.js, and nothing from this file.

export const TICKET_TESTS = [
  { text: 'The page has a pale background, and the ticket is centered both ways.', run: t => {
    const ticket = t.one('article')
    const page = t.pageColor()
    if (t.light(page) < 0.5) return 'The page background is not pale.'
    if (page.join() === '255,255,255') return 'The page background is still white.'
    const { x, y } = t.offCenter(ticket)
    if (x > 4) return 'The ticket is not in the middle from side to side.'
    return y <= 4 || 'The ticket is not in the middle from top to bottom.'
  } },
  { text: 'The ticket is white, with rounded corners and space inside.', run: t => {
    const style = t.css(t.one('article'))
    if (t.apart(t.rgb(style.backgroundColor), [255, 255, 255]) > 6) return 'The ticket is not white.'
    if (parseFloat(style.borderTopLeftRadius) < 4) return 'The corners are not rounded.'
    return Math.min(parseFloat(style.paddingLeft), parseFloat(style.paddingTop)) >= 12 || 'There is little or no space inside the ticket.'
  } },
  { text: 'It is never wider than 340px, padding included, and still fits a narrower window.', at: [800, 280], run: t => {
    const width = t.one('article').getBoundingClientRect().width
    if (width > 340.5) return `It is ${Math.round(width)}px wide.`
    return !t.scrollsSideways() || `In a window ${innerWidth}px wide, the page scrolls sideways.`
  } },
  { text: 'The button has a strong color, words you can read, and its own outline for the Tab key.', run: t => {
    const button = t.one('button')
    const back = t.rgb(t.css(button).backgroundColor)
    if (t.contrast(back, [255, 255, 255]) < 3) return 'The button does not stand out from the white ticket.'
    if (t.contrast(back, t.rgb(t.css(button).color)) < 4.5) return 'The words on the button are hard to read.'
    return t.stateRules(button, 'focus').some(style => t.showsOutline(style)) || 'There is no :focus-visible rule that draws an outline.'
  } },
]

export const MARKET_TESTS = [
  { text: 'It has the same words and colors.', run: t => {
    const [title, words, button] = [t.one('h1'), t.one('p'), t.one('button')]
    if (!/night market/i.test(title.textContent)) return 'The title is different.'
    if (!/lanterns, noodles and live music/i.test(words.textContent)) return 'The text is different.'
    if (!/find a stall/i.test(button.textContent)) return 'The button says something different.'
    if (t.apart(t.pageColor(), [20, 33, 61]) > 30) return 'The page is a different color.'
    if (t.apart(t.rgb(t.css(button.parentElement).backgroundColor), [255, 248, 231]) > 20) return 'The card is a different color.'
    return t.apart(t.rgb(t.css(button).backgroundColor), [194, 65, 12]) <= 30 || 'The button is a different color.'
  } },
  { text: 'The corners and spacing look the same.', run: t => {
    const [title, words, button] = ['h1', 'p', 'button'].map(name => t.one(name).getBoundingClientRect())
    const style = t.css(t.one('button').parentElement)
    if (Math.abs(parseFloat(style.borderTopLeftRadius) - 32) > 10) return 'The corners of the card are not as round as the goal.'
    if (Math.abs(parseFloat(style.paddingLeft) - 40) > 10) return 'The space inside the card is different.'
    const [first, second] = [words.top - title.bottom, button.top - words.bottom]
    if (Math.abs(first - second) > 3) return 'The space above the text and below it is not the same.'
    return Math.abs(first - 24) <= 8 || 'The space between the title, text and button is different.'
  } },
  { text: 'The card stays in the middle, stops at the same width, and still fits a narrow window.', at: [800, 260], run: t => {
    const card = t.one('button').parentElement
    const width = card.getBoundingClientRect().width
    const { x, y } = t.offCenter(card)
    if (t.scrollsSideways()) return `In a window ${innerWidth}px wide, the page scrolls sideways.`
    if (x > 4 || y > 4) return 'The card is not in the middle both ways.'
    return innerWidth < 300 || Math.abs(width - 300) <= 12 || `The card is ${Math.round(width)}px wide. The goal is a little ${width > 300 ? 'narrower' : 'wider'}.`
  } },
  { text: 'The button darkens under the mouse, and shows an outline when you Tab to it.', run: t => {
    const button = t.one('button')
    const now = t.light(t.rgb(t.css(button).backgroundColor))
    const hover = t.stateRules(button, 'hover').map(style => style.backgroundColor).filter(Boolean)
    if (!hover.some(color => t.light(t.rgb(color)) < now)) return 'There is no :hover rule that makes the button darker.'
    return t.stateRules(button, 'focus').some(style => t.showsOutline(style)) || 'There is no :focus-visible rule that draws an outline.'
  } },
]

export const INVENTORY_TESTS = [
  { text: 'There are three cards, each with its own button. They sit in a row when there is space, and wrap when there is not.', at: [1000, 320], run: t => {
    const cards = t.cards()
    if (cards.length < 3) return `Found ${cards.length} ${cards.length === 1 ? 'card' : 'cards'} with a button.`
    const rows = new Set(cards.map(card => Math.round(card.getBoundingClientRect().top))).size
    if (innerWidth > 900) return rows === 1 || 'In a wide window the cards are not in one row.'
    return rows > 1 || 'In a narrow window the cards do not move to a new row.'
  } },
  { text: 'Each figure can be hidden and brought back without affecting the others.', run: async t => {
    const cards = t.cards()
    if (cards.length < 3) return 'This needs three cards, each with its own button.'
    for (const card of cards) {
      const before = cards.map(t.wordsIn)
      await t.press(card.querySelector('button'))
      const after = cards.map(t.wordsIn)
      const own = cards.indexOf(card)
      if (after[own].length >= before[own].length) return `Pressing button ${own + 1} hides nothing in its card.`
      if (after.some((words, i) => i !== own && words !== before[i])) return `Pressing button ${own + 1} changes another card.`
      await t.press(card.querySelector('button'))
      if (cards.map(t.wordsIn).join('|') !== before.join('|')) return `Pressing button ${own + 1} again does not bring its figure back.`
    }
    return true
  } },
  { text: 'The button always says what it will do next.', run: async t => {
    const cards = t.cards()
    if (cards.length < 3) return 'This needs three cards, each with its own button.'
    for (const card of cards) {
      const button = card.querySelector('button')
      const before = t.label(button)
      await t.press(button)
      if (t.label(button) === before) return `Still says "${before}" after you press it.`
      await t.press(button)
      if (t.label(button) !== before) return `Does not go back to "${before}".`
    }
    return true
  } },
  { text: 'A long product name wraps, and the page never scrolls sideways.', at: [1000, 320], run: t => {
    const cards = t.cards()
    if (cards.length < 3) return 'This needs three cards, each with its own button.'
    for (const card of cards) {
      const name = card.querySelector('h1, h2, h3, h4') ?? [...card.querySelectorAll('*')].find(item => !item.children.length && item.tagName !== 'BUTTON')
      if (name) name.textContent = 'Extra long waterproof outdoor storage container with a matching lid'
    }
    return !t.scrollsSideways() || `With a long name, a window ${innerWidth}px wide scrolls sideways.`
  } },
]

export const QUESTION_TESTS = [
  { text: 'The colors, corners and spacing look the same.', run: t => {
    const cards = t.cards()
    if (cards.length !== 3) return `The goal has three questions, each with a button. Found ${cards.length}.`
    if (t.apart(t.pageColor(), [224, 242, 254]) > 20) return 'The page is a different color.'
    const style = t.css(cards[0])
    if (t.apart(t.rgb(style.backgroundColor), [255, 255, 255]) > 6) return 'The cards are not white.'
    if (Math.abs(parseFloat(style.borderTopLeftRadius) - 12) > 5) return 'The corners are different.'
    if (Math.abs(parseFloat(style.paddingLeft) - 20) > 6) return 'The space inside the cards is different.'
    const gap = cards[1].getBoundingClientRect().top - cards[0].getBoundingClientRect().bottom
    return Math.abs(gap - 12) <= 5 || 'The space between the cards is different.'
  } },
  { text: 'Every answer is on the page, and starts hidden.', run: t => {
    for (const answer of ['Yes, on a lead.', 'There are 20 spaces behind the hall.', 'Only for the evening tour.']) {
      if (!document.body.textContent.includes(answer)) return `Did not find the answer "${answer}"`
      if (document.body.innerText.includes(answer)) return `"${answer}" is showing from the start.`
    }
    return true
  } },
  { text: 'Each button opens and closes only its own answer.', run: async t => {
    const cards = t.cards()
    if (cards.length !== 3) return 'This needs three questions, each with its own button.'
    for (const card of cards) {
      const before = cards.map(t.wordsIn)
      const own = cards.indexOf(card)
      await t.press(card.querySelector('button'))
      const after = cards.map(t.wordsIn)
      if (after[own].length <= before[own].length) return `Button ${own + 1} does not show its answer.`
      if (after.some((words, i) => i !== own && words !== before[i])) return `Button ${own + 1} changes another question.`
      await t.press(card.querySelector('button'))
      if (cards.map(t.wordsIn).join('|') !== before.join('|')) return `Button ${own + 1} does not hide its answer again.`
    }
    return true
  } },
  { text: 'The button says Show answer or Hide answer, whichever it will do next.', run: async t => {
    const cards = t.cards()
    if (cards.length !== 3) return 'This needs three questions, each with its own button.'
    for (const card of cards) {
      const button = card.querySelector('button')
      if (!/^show answer$/i.test(t.label(button))) return `A closed question says "${t.label(button)}".`
      await t.press(button)
      if (!/^hide answer$/i.test(t.label(button))) return `An open question says "${t.label(button)}".`
      await t.press(button)
      if (!/^show answer$/i.test(t.label(button))) return `A question that is closed again says "${t.label(button)}".`
    }
    return true
  } },
]
