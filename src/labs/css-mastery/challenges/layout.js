// Lessons 01–11: the box model, centring, stacking, overflow, flexbox and grid. The shape of an entry is
// ChallengeHelp in src/components/lesson/player/lessonSeries.ts.
import { checkCentred, checkRow, inFirstRow, isOnTop, near, px } from './shared.js'

/** Cards in a row whose buttons all sit on the bottom edge. */
const buttonsAtTheBottom = [
  ['The cards are the same height', t => {
    const heights = t.all('.card').map(card => Math.round(t.box(card).height))
    t.ok(new Set(heights).size === 1, `Their heights are ${heights.join('px, ')}px.`)
  }],
  ['The buttons line up at the bottom, whatever the length of the text', t => {
    for (const card of t.all('.card')) {
      const gap = t.box(card).bottom - t.box(t.$('button', card)).bottom
      t.ok(near(gap, 25, 3), `In “${t.text(t.$('h3', card))}” there are ${px(gap)} under the button. Only the card's own padding should be there.`)
    }
  }],
]

const columns = (t, selector) => inFirstRow(t, t.all(selector))

export default {
  '01 ch-nav': {
    checks: [
      ['The three buttons are in one row', t => t.ok(inFirstRow(t, t.all('.btn')) === 3, `${inFirstRow(t, t.all('.btn'))} of them share the first row.`)],
      ['They keep their colour and padding', t => {
        for (const button of t.all('.btn')) t.ok(t.colour(button, 'background-color') === 'blue' && t.style(button, 'padding-left') === '24px', 'The blue background or the 24px of padding is gone.')
      }],
    ],
    hint: 'A `div` is a block: it takes the whole width, so the next one goes below it. Which `display` value flows like a word in a line and still keeps its padding?',
    answer: [['css', '/* Make these sit side by side */', 'display: inline-block;']],
    why: 'An `inline-block` is only as wide as its content, so the next one fits beside it, the way words do. Inside it is still a box, so its padding and margin count in every direction.',
  },

  '01 ch-layout': {
    checks: [
      ['They are side by side, with the sidebar 200px wide', t => {
        const [side, content] = [t.box(t.$('.sidebar')), t.box(t.$('.content'))]
        t.ok(near(side.width, 200), `The sidebar is ${px(side.width)} wide.`)
        t.ok(near(side.top, content.top) && content.left >= side.right - 1, 'The content is still below the sidebar.')
      }],
      ['The content fills what is left, in a wide window and a narrow one', async t => {
        for (const width of [1000, 640]) {
          await t.resize(width)
          const [side, content, wrapper] = ['.sidebar', '.content', '.wrapper'].map(name => t.box(t.$(name)))
          t.ok(near(side.top, content.top), `In a window ${width}px wide the content drops below the sidebar.`)
          t.ok(wrapper.right - content.right <= 26 && content.right <= wrapper.right + 1, `In a window ${width}px wide there are ${px(wrapper.right - content.right)} left over on the right.`)
        }
      }],
    ],
    hint: 'With `inline-block`, the second width has to be worked out: `calc(100% - 200px)`. With `display: flex` on the wrapper, `flex: 1` tells the content to take whatever is left.',
    answer: [
      ['css', '  background: #1e293b;\n  padding: 8px;', '  display: flex;\n  background: #1e293b;\n  padding: 8px;'],
      ['css', '/* Make me 200px wide and inline-block */', 'width: 200px;'],
      ['css', '/* Make me fill the remaining space and inline-block */', 'flex: 1;'],
    ],
    why: '`display: flex` puts the wrapper\'s children in a row. `flex: 1` hands the content all the width the sidebar doesn\'t use, so there is no sum to do again when the window or the sidebar changes.',
  },

  '02 ch-fix-overflow': {
    checks: [
      ['The blue box stays inside its container', t => {
        const [inner, outer] = [t.box(t.$('.inner')), t.box(t.$('.container'))]
        t.ok(inner.right <= outer.right, `It sticks out by ${px(inner.right - outer.right)}.`)
      }],
      ['It still fills the width and keeps its padding', t => {
        const [inner, outer] = [t.box(t.$('.inner')), t.box(t.$('.container'))]
        t.ok(t.style(t.$('.inner'), 'padding-left') === '24px', 'The padding is no longer 24px.')
        t.ok(outer.right - inner.right < 12, `There are ${px(outer.right - inner.right)} left over on its right.`)
      }],
    ],
    hint: '`width: 100%` normally sets the width of the content only, and the padding and border are added outside it. One property decides what `width` measures.',
    answer: [['css', '/* Make the padding and border count as part of the width */', 'box-sizing: border-box;']],
    why: 'With `border-box`, `width` means the whole box from border to border. The content shrinks to make room for 24px of padding and 3px of border on each side, so 100% is exactly 100%.',
  },

  '02 ch-card': {
    checks: [
      ['The card has 24px of padding, a border and corners of 8px', t => {
        const card = t.$('.card')
        t.ok(t.style(card, 'padding-left') === '24px' && t.style(card, 'padding-top') === '24px', `Its padding is ${t.style(card, 'padding-top')} at the top and ${t.style(card, 'padding-left')} at the left.`)
        t.ok(parseFloat(t.style(card, 'border-top-width')) >= 1, 'It has no border. A border needs a width, a style and a colour.')
        t.ok(t.style(card, 'border-top-left-radius') === '8px', `Its corners are ${t.style(card, 'border-top-left-radius')}.`)
      }],
      ['It is in the middle, in a wide window and a narrower one', async t => {
        for (const width of [1100, 800]) {
          await t.resize(width)
          t.ok(t.box(t.$('.card')).width < width - 100, 'It takes the whole width of the page. Give it a width of its own.')
          checkCentred(t, t.$('.card'), t.doc.body, { down: false })
        }
      }],
    ],
    hint: 'A block with a width leaves space beside it. `auto` on the left and right margins shares that space out equally.',
    answer: [['css', '/* Add: width, padding: 24px, border, border-radius, margin: 0 auto */', 'width: 400px;\n  margin: 0 auto;\n  padding: 24px;\n  border: 1px solid #334155;\n  border-radius: 8px;']],
    why: '`auto` margins split the free space in two. Without a width there is no free space, because a block is already as wide as its parent, so `margin: 0 auto` alone does nothing you can see.',
  },

  '03 ch-modal': {
    checks: [
      ['The overlay covers the whole window', async t => {
        for (const [width, height] of [[1100, 800], [600, 500]]) {
          await t.resize(width, height)
          const box = t.box(t.$('.modal-overlay'))
          t.ok(near(box.left, 0) && near(box.top, 0) && near(box.width, width, 18) && near(box.height, height), `In a window of ${width} by ${height} the overlay is ${px(box.width)} by ${px(box.height)}.`)
        }
      }],
      ['It stays put when the page scrolls', t => t.ok(t.style(t.$('.modal-overlay'), 'position') === 'fixed', `Its position is ${t.style(t.$('.modal-overlay'), 'position')}.`)],
      ['The modal is exactly in the middle', t => checkCentred(t, t.$('.modal'), t.$('.modal-overlay'))],
    ],
    hint: 'Two jobs for the overlay. To cover the window: a position that ignores the page, with all four sides at 0. To centre the modal: a flex container has one property for each direction.',
    answer: [
      ['css', '/* Make this cover the full viewport */', 'position: fixed;\n  inset: 0;'],
      ['css', '/* Center the .modal inside it using flexbox */', 'display: flex;\n  justify-content: center;\n  align-items: center;'],
    ],
    why: '`fixed` measures from the window, and `inset: 0` pins all four sides to its edges. Then `justify-content` centres along the row and `align-items` across it. Neither needs to know how big the modal is.',
  },

  '03 ch-card-center': {
    checks: [
      ['The card is in the middle, both ways', t => checkCentred(t, t.$('.card'), t.$('.container'))],
      ['Its size still comes from its content', t => t.ok(t.box(t.$('.card')).width < 500, 'The card is as wide as its container.')],
      ['It isn\'t positioned by hand', t => t.ok(!['absolute', 'fixed'].includes(t.style(t.$('.card'), 'position')), 'Use flexbox or grid on the container.')],
    ],
    hint: 'The container does the centring, not the card. Pick flex and set one property for each direction, or grid, where `place-items` sets both.',
    answer: [['css', '/* Center the card inside using flex or grid */', 'display: grid;\n  place-items: center;']],
    why: '`place-items: center` is short for `align-items` and `justify-items`. The browser measures the card first and then shares out the space around it, so it stays centred when the text changes.',
  },

  '04 ch-fix-tooltip': {
    checks: [
      ['The tooltip is in front of the panel', t => {
        const [tip, panel] = [t.box(t.$('.tooltip')), t.box(t.$('.panel'))]
        const y = (Math.max(tip.top, panel.top) + Math.min(tip.bottom, panel.bottom)) / 2
        const x = (Math.max(tip.left, panel.left) + Math.min(tip.right, panel.right)) / 2
        t.ok(isOnTop(t, t.$('.tooltip'), x, y), 'Where the two overlap, the panel is still in front.')
      }],
      ['The card is still see-through and the tooltip is still at its edge', t => {
        t.ok(t.style(t.$('.card-wrapper'), 'opacity') === '0.9', 'Leave the opacity of 0.9: the design asks for it.')
        const [tip, card] = [t.box(t.$('.tooltip')), t.box(t.$('.card'))]
        t.ok(tip.top < card.bottom && tip.bottom > card.bottom, 'The tooltip has moved away from the card.')
      }],
      ['The panel keeps its z-index of 3', t => t.ok(t.style(t.$('.panel'), 'z-index') === '3', 'Change the card\'s side, not the panel.')],
    ],
    hint: 'The tooltip\'s 9999 only counts inside `.card-wrapper`. On the page, the wrapper competes as one flat picture, with its own `z-index`. What does it have to beat?',
    answer: [['css', 'z-index: 1;\n  /* The tooltip is behind .panel. Which number decides that? */', 'z-index: 4;']],
    why: 'The browser flattens `.card-wrapper` and everything in it into one layer, then stacks that layer at the wrapper\'s own `z-index`. At 1 the whole layer was under the panel\'s 3, tooltip included. At 4 the whole layer is in front.',
  },

  '04 ch-modal-z': {
    checks: [
      ['The overlay covers the whole window', t => {
        const box = t.box(t.$('.modal-overlay'))
        t.ok(near(box.top, 0) && near(box.height, 800) && near(box.width, 1100, 18), `In a window of 1100 by 800 it is ${px(box.width)} by ${px(box.height)}, starting ${px(box.top)} from the top.`)
        t.ok(t.style(t.$('.modal-overlay'), 'position') === 'fixed', 'It would scroll away with the page. Use the position that is measured from the window.')
      }],
      ['It is in front of everything, by a z-index of its own', t => {
        const deep = t.box(t.$('.deep-element'))
        t.ok(isOnTop(t, t.$('.modal-overlay'), deep.left + 20, deep.top + 20), 'The deep element is in front of it.')
        t.ok(Number(t.style(t.$('.modal-overlay'), 'z-index')) >= 1, 'It has no z-index, so any positioned element added after it would cover it.')
      }],
      ['The modal is in the middle', t => checkCentred(t, t.$('.modal'), t.$('.modal-overlay'))],
    ],
    hint: 'Cover the window as in the last lesson, then give the overlay a `z-index`. The deep element has 500, but look at its parent: does that 500 count on the page?',
    answer: [['css', '/* Add position: fixed, inset: 0, z-index, and centering */', 'position: fixed;\n  inset: 0;\n  z-index: 10;\n  display: grid;\n  place-items: center;']],
    why: '10 is enough to beat 500, because the 500 is trapped inside `.page-content`, whose `transform` makes a stacking context. On the page only `.page-content` itself competes, and it has no `z-index`.',
  },

  '05 ch-overflow-card': {
    checks: [
      ['The long card can be scrolled, and nothing spills out of it', t => {
        const card = t.$('.long-content')
        t.ok(card.scrollHeight > card.clientHeight, 'The content fits. Leave the card at 150px high.')
        t.ok(['auto', 'scroll'].includes(t.style(card, 'overflow-y')), `Its overflow-y is ${t.style(card, 'overflow-y')}.`)
      }],
      ['The short card gets no scrollbar', t => {
        t.ok(t.style(t.$('.short-content'), 'overflow-y') === 'auto', 'With “scroll” the bar is always there, even when there is nothing to scroll. With “visible” or “hidden” there is never one.')
      }],
    ],
    hint: 'Four values: `visible` spills, `hidden` cuts off, `scroll` always shows a bar. The fourth one decides for itself.',
    answer: [['css', '/* Let a card scroll when its content is too tall, and only then */', 'overflow-y: auto;']],
    why: '`auto` asks a question for each card: is the content taller than the box? The same rule gives the long card a scrollbar and leaves the short one alone. `overflow-y` limits it to up and down.',
  },

  '05 ch-readable': {
    checks: [
      ['Lines are at most 65 characters wide', t => {
        const probe = t.doc.createElement('div')
        probe.style.width = '65ch'
        t.$('.article').append(probe)
        const wanted = t.box(probe).width
        probe.remove()
        t.ok(near(parseFloat(t.style(t.$('.article'), 'max-width')), wanted, 2), `Its max-width is ${t.style(t.$('.article'), 'max-width')}. 65ch is ${px(wanted)} here.`)
      }],
      ['The article is in the middle of a wide page', t => {
        t.ok(t.box(t.$('.article')).width < 900, 'It takes the whole width of the page.')
        checkCentred(t, t.$('.article'), t.doc.body, { down: false })
      }],
      ['On a narrow screen it fits, with space beside the text', async t => {
        await t.resize(340)
        const [box, text] = [t.box(t.$('.article')), t.box(t.$('p'))]
        t.ok(box.right <= 341, 'It is wider than a screen of 340px. Is it max-width and not width?')
        t.ok(text.left >= 12 && 340 - text.right >= 12, `There are ${px(text.left)} and ${px(340 - text.right)} beside the text.`)
      }],
    ],
    hint: '`max-width` is a limit, so on a small screen the article can still be narrower. `ch` is the width of a 0 in the current font. You centred a block with a width in lesson 2.',
    answer: [['css', '/* Add: max-width: 65ch, margin: 0 auto, and side padding */', 'max-width: 65ch;\n  margin: 0 auto;']],
    why: 'A limit in `ch` grows with the font, so the lines stay about as long to read at any text size. On a phone the limit is never reached, the article fills the screen, and its padding keeps the words off the edges.',
  },

  '06 ch-navbar': {
    checks: [
      ['The logo is on the left and the links are on the right, in one row', t => {
        const [bar, logo, links] = [t.box(t.$('.navbar')), t.box(t.$('.logo')), t.all('.nav-links a').map(link => t.box(link))]
        t.ok(near(logo.left - bar.left, 24, 4), `The logo is ${px(logo.left - bar.left)} from the left edge.`)
        t.ok(near(bar.right - links.at(-1).right, 24, 4), `The last link is ${px(bar.right - links.at(-1).right)} from the right edge.`)
        checkRow(t, [t.$('.logo'), ...t.all('.nav-links a')], 'The logo and links')
      }],
      ['In a narrow window the links go below the logo and nothing is cut off', async t => {
        await t.resize(300)
        t.ok(t.box(t.$('.nav-links')).top >= t.box(t.$('.logo')).bottom - 1, 'The links are still beside the logo.')
        t.ok(t.doc.documentElement.scrollWidth <= 300, 'Something is wider than the window.')
      }],
    ],
    hint: 'The bar has two children: the logo and the group of links. One property pushes them to opposite ends, one centres them up and down, and one lets the second drop to a new line. The group is a flex row of its own.',
    answer: [
      ['css', '/* Add flex layout here */', 'display: flex;\n  justify-content: space-between;\n  align-items: center;\n  flex-wrap: wrap;'],
      ['css', '/* Make this a flex row with gap */', 'display: flex;\n  flex-wrap: wrap;\n  gap: 4px;'],
    ],
    why: '`space-between` puts all the free space between the two children. The links stay together because the bar sees them as one child. When both no longer fit, `flex-wrap` starts a new line instead of squeezing them.',
  },

  '06 ch-card-footer': {
    checks: buttonsAtTheBottom,
    hint: 'First stack the card\'s children in a flex column. Then there is free space below the button in the shorter card. An `auto` margin on one side swallows all the free space on that side.',
    answer: [
      ['css', '/* Add flex-direction: column here */', 'display: flex;\n  flex-direction: column;'],
      ['css', '/* Add margin-top: auto to push to bottom */', 'margin-top: auto;'],
    ],
    why: 'The row makes both cards as tall as the taller one, which leaves spare height in the other. `margin-top: auto` takes all of it, above the button, so the button ends up at the bottom. It only works because the card is a flex container.',
  },

  '07 ch-pricing': {
    checks: buttonsAtTheBottom,
    hint: 'The cards are already equal in height: `stretch` is what a flex row does by default. What is missing is inside each card: a column, and a button that takes the spare space above itself.',
    answer: [
      ['css', '/* Add align-items: stretch */', 'align-items: stretch;'],
      ['css', '/* Add display: flex; flex-direction: column */', 'display: flex;\n  flex-direction: column;'],
      ['css', '/* Add margin-top: auto */', 'margin-top: auto;'],
    ],
    why: 'Two flex containers do two jobs. The outer row makes the cards equally tall. The inner column gives the button something to push against: its `auto` margin takes up the height that the text doesn\'t need.',
  },

  '07 ch-header': {
    checks: [
      ['Logo on the left, links in between, button on the right', t => {
        const [header, logo, nav, cta] = ['.header', '.logo', '.nav', '.cta'].map(name => t.box(t.$(name)))
        t.ok(near(logo.left - header.left, 32, 4) && near(header.right - cta.right, 32, 4), `The logo is ${px(logo.left - header.left)} from the left edge and the button ${px(header.right - cta.right)} from the right.`)
        t.ok(near(nav.left - logo.right, cta.left - nav.right, 3), `The gaps on either side of the links are ${px(nav.left - logo.right)} and ${px(cta.left - nav.right)}.`)
      }],
      ['Everything is level with the middle of the header', t => {
        const middle = element => t.box(element).top + t.box(element).height / 2
        for (const name of ['.logo', '.nav', '.cta']) t.ok(near(middle(t.$(name)), middle(t.$('.header')), 2.5), `${name} is ${px(Math.abs(middle(t.$(name)) - middle(t.$('.header'))))} off the middle.`)
      }],
      ['The links are in a row with a gap', t => {
        checkRow(t, t.all('.nav a'), 'The links')
        t.ok(t.style(t.$('.nav'), 'display') === 'flex' && parseFloat(t.style(t.$('.nav'), 'column-gap')) > 0, 'Make .nav a flex container with a gap.')
      }],
    ],
    hint: 'With three children, `space-between` puts the first at one end, the last at the other and the middle one in between. The header is 64px high, so there is height to centre in.',
    answer: [
      ['css', '/* Add flex layout: space-between + align-items center */', 'display: flex;\n  justify-content: space-between;\n  align-items: center;'],
      ['css', '/* Make this a flex row with gap */', 'display: flex;\n  gap: 8px;'],
    ],
    why: '`space-between` makes the two gaps equal. That isn\'t quite the same as putting the links in the middle of the page: the button is wider than the logo, so the links sit a little to the left of centre.',
  },

  '08 ch-sidebar': {
    checks: [
      ['The sidebar is 280px wide, even when space is short', async t => {
        for (const width of [1100, 420]) {
          await t.resize(width)
          t.$('.content').firstElementChild.textContent = 'x'.repeat(40)
          t.ok(near(t.box(t.$('.sidebar')).width, 280), `In a window ${width}px wide it is ${px(t.box(t.$('.sidebar')).width)}.`)
        }
      }],
      ['The content takes the rest', t => {
        const [layout, content] = [t.box(t.$('.layout')), t.box(t.$('.content'))]
        t.ok(near(content.right, layout.right), `There are ${px(layout.right - content.right)} left over beside the content.`)
      }],
    ],
    hint: '`flex` takes three values: how much to grow, how much to shrink, and the size to start from. Which three say “280px, always”?',
    answer: [
      ['css', '/* Make this fixed at 280px and never shrink */', 'flex: 0 0 280px;'],
      ['css', '/* Make this fill remaining space */', 'flex: 1;'],
    ],
    why: '`flex: 0 0 280px` means: start at 280px, take no spare space, and give none up. A plain `width: 280px` would be only a wish, because flex items shrink by default when the row is too full.',
  },

  '08 ch-avatar-row': {
    checks: [
      ['The avatar stays 40 by 40, even beside a very long name', t => {
        t.$('.user-info strong').textContent = 'x'.repeat(80)
        const box = t.box(t.$('.avatar'))
        t.ok(near(box.width, 40) && near(box.height, 40), `Beside a long name it is ${px(box.width)} by ${px(box.height)}.`)
      }],
      ['The name and role take the rest of the card', t => {
        const [card, info] = [t.box(t.$('.user-card')), t.box(t.$('.user-info'))]
        t.ok(near(card.right - info.right, 17, 2), `There are ${px(card.right - info.right)} beside the text. Only the card's padding should be there.`)
      }],
    ],
    hint: '`flex: none` is short for “don\'t grow, don\'t shrink”. For the text, one number says “take what is left”.',
    answer: [
      ['css', '/* Add flex: none to prevent growing/shrinking */', 'flex: none;'],
      ['css', '/* Add flex: 1 to fill remaining space */', 'flex: 1;'],
    ],
    why: 'When a row is too full, flex items give up width, and a round avatar becomes an oval. `flex: none` takes the avatar out of that bargain, so only the text has to adapt.',
  },

  '09 ch-card-grid': {
    checks: [
      ['Eight cards in rows of four, all the same width', t => {
        t.ok(columns(t, '.card') === 4, `There are ${columns(t, '.card')} cards in the first row.`)
        const widths = t.all('.card').map(card => t.box(card).width)
        t.ok(Math.max(...widths) - Math.min(...widths) < 2, 'The columns are not equally wide.')
      }],
      ['There are 24px between them, both ways', t => {
        const [first, second, , , fifth] = t.all('.card').map(card => t.box(card))
        t.ok(near(second.left - first.right, 24) && near(fifth.top - first.bottom, 24), `There are ${px(second.left - first.right)} between columns and ${px(fifth.top - first.bottom)} between rows.`)
      }],
      ['Rows are at least 180px high, and grow when a card needs more', t => {
        const cards = t.all('.card')
        t.ok(t.box(cards[0]).height >= 179, `The first row is ${px(t.box(cards[0]).height)} high.`)
        const tall = t.doc.createElement('div')
        tall.style.height = '300px'
        cards[0].append(tall)
        t.ok(t.box(cards[0]).height >= 300, 'A card with 300px of content sticks out of its row.')
      }],
    ],
    hint: '`repeat(4, 1fr)` makes four equal shares. Rows you don\'t list are made automatically, and `grid-auto-rows` sets their height. `minmax(least, most)` lets them grow.',
    answer: [['css', '/* Add: display: grid, grid-template-columns with repeat(4, 1fr), gap: 24px, grid-auto-rows with minmax(180px, auto) */', 'display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 24px;\n  grid-auto-rows: minmax(180px, auto);']],
    why: 'You describe the columns, and the grid makes as many rows as the cards need. `1fr` is a share of what is left after the gaps, so four columns and three gaps fit exactly. `minmax(180px, auto)` sets a floor and no ceiling.',
  },

  '09 ch-auto-grid': {
    checks: [
      ['As many photos in a row as fit, each at least 200px wide', async t => {
        for (const [width, wanted] of [[1100, 5], [720, 3], [500, 2], [300, 1]]) {
          await t.resize(width)
          t.ok(columns(t, '.photo') === wanted, `In a window ${width}px wide there are ${columns(t, '.photo')} in a row, and ${wanted} fit.`)
          t.ok(t.box(t.$('.photo')).width >= 199, `In a window ${width}px wide a photo is ${px(t.box(t.$('.photo')).width)}.`)
        }
      }],
      ['The row is always full', async t => {
        await t.resize(720)
        const right = Math.max(...t.all('.photo').map(photo => t.box(photo).right))
        t.ok(near(right, t.box(t.$('.photo-grid')).right), `There are ${px(t.box(t.$('.photo-grid')).right - right)} left over at the end of a row.`)
      }],
      ['There is no media query', t => t.ok(!/@media/.test(t.code('css')), 'The grid can do this by itself.')],
    ],
    hint: 'In `repeat()`, a word can stand in place of the number of columns, and it means “as many as fit”. The size of each is a `minmax`: at least 200px, at most one share.',
    answer: [['css', '/* Add: responsive columns using auto-fill and minmax(200px, 1fr) */', 'grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));']],
    why: 'The browser counts how many columns of 200px fit, gaps included. Then `1fr` shares the leftover width among them, so the row is always full. It counts again whenever the width changes.',
  },

  '10 ch-dashboard': {
    checks: [
      ['Header and footer go across the whole page', t => {
        const page = t.box(t.$('.page'))
        for (const name of ['.header', '.footer']) t.ok(near(t.box(t.$(name)).width, page.width), `${name} is ${px(t.box(t.$(name)).width)} wide, and the page ${px(page.width)}.`)
        t.ok(near(t.box(t.$('.footer')).bottom, page.bottom), 'The footer isn\'t at the bottom of the page.')
      }],
      ['Sidebar 200px on the left, main beside it taking the rest', t => {
        const [side, main, page] = ['.sidebar', '.main', '.page'].map(name => t.box(t.$(name)))
        t.ok(near(side.width, 200), `The sidebar is ${px(side.width)} wide.`)
        t.ok(near(side.top, main.top) && near(main.left, side.right, 30) && near(main.right, page.right), 'Main isn\'t beside the sidebar, or doesn\'t reach the right edge.')
      }],
      ['The spare height goes to the middle row', t => t.ok(t.box(t.$('.main')).height > 400, `Main is only ${px(t.box(t.$('.main')).height)} high in a window of 800px.`)],
      ['It is drawn with grid-template-areas', t => t.ok(t.style(t.$('.page'), 'grid-template-areas') !== 'none', 'Name the areas on .page.')],
    ],
    hint: 'Draw the page with words: one string per row, one word per column. The same word twice in a row makes that area span both columns. Then each part says which word it is, with `grid-area`.',
    answer: [
      ['css', '/* Add: display: grid, columns, rows, and grid-template-areas */', "display: grid;\n  grid-template-columns: 200px 1fr;\n  grid-template-rows: 60px 1fr 48px;\n  grid-template-areas:\n    'header  header'\n    'sidebar main'\n    'footer  footer';"],
      ['css', '/* Assign each element to its area with grid-area */', '.header  { grid-area: header; }\n.sidebar { grid-area: sidebar; }\n.main    { grid-area: main; }\n.footer  { grid-area: footer; }\n'],
    ],
    why: 'The strings are a picture of the page. `grid-area` ties each element to its word, so where things go no longer depends on their order in the HTML. The middle row is `1fr`, which gives it all the height the other two don\'t use.',
  },

  '10 ch-responsive-areas': {
    checks: [
      ['A wide window still shows the desktop layout', t => {
        const [side, main] = [t.box(t.$('.sidebar')), t.box(t.$('.main'))]
        t.ok(near(side.width, 200) && near(side.top, main.top), 'At 1100px the sidebar should be 200px wide, beside main.')
      }],
      ['Below 768px the four parts are stacked, each at full width', async t => {
        await t.resize(700)
        const parts = ['.header', '.sidebar', '.main', '.footer'].map(name => t.box(t.$(name)))
        t.ok(parts.every(part => near(part.width, 700, 18)), `At 700px their widths are ${parts.map(part => px(part.width)).join(', ')}.`)
        t.ok(parts.every((part, i) => !i || part.top >= parts[i - 1].bottom - 1), 'They are not one below another in the order header, sidebar, main, footer.')
      }],
      ['There, too, main gets the spare height', async t => {
        await t.resize(700)
        const [side, main] = [t.box(t.$('.sidebar')).height, t.box(t.$('.main')).height]
        t.ok(main > side, `The sidebar is ${px(side)} high and main ${px(main)}. The old rows still apply: there are four now, and the second is the sidebar.`)
      }],
    ],
    hint: 'Inside `@media`, change three things on `.page`: one column, four strings of one word, and the rows. The desktop rows give `1fr` to the second row, and on a phone that is the sidebar.',
    answer: [['css', '/* Add a @media (max-width: 768px) query here that stacks everything in one column */', "@media (max-width: 767px) {\n  .page {\n    grid-template-columns: 1fr;\n    grid-template-rows: auto auto 1fr auto;\n    grid-template-areas:\n      'header'\n      'sidebar'\n      'main'\n      'footer';\n  }\n}"]],
    why: 'Only `.page` changes. Each part still says “I am the sidebar”, and the new picture says where the sidebar goes. The query comes after the desktop rule, so where both apply, the later one wins.',
  },

  '11 ch-page-layout': {
    checks: [
      ['Header 64px, footer 48px at the bottom, main takes the rest', t => {
        const [header, main, footer] = ['.header', '.main', '.footer'].map(name => t.box(t.$(name)))
        t.ok(near(header.height, 64) && near(footer.height, 48), `The header is ${px(header.height)} high and the footer ${px(footer.height)}.`)
        t.ok(near(footer.bottom, 800) && near(main.height, 688, 3), 'In a window 800px high the footer should end at the bottom, with main filling the space above it.')
      }],
      ['.page is a grid, and .header a flex row', t => {
        t.ok(t.style(t.$('.page'), 'display') === 'grid', '.page is not a grid.')
        t.ok(t.style(t.$('.header'), 'display') === 'flex', '.header is not a flex container.')
      }],
      ['In the header: logo left, links right, all level', t => {
        const [header, nav] = [t.box(t.$('.header')), t.box(t.$('.nav'))]
        t.ok(near(header.right - nav.right, 24, 4), `The links end ${px(header.right - nav.right)} from the right edge.`)
        checkRow(t, [t.$('.logo'), ...t.all('.nav a')], 'The logo and links')
      }],
    ],
    hint: 'Grid for the page: three rows, and the middle one is `1fr`. Flex for the header: two children pushed to the two ends.',
    answer: [
      ['css', '/* Add: display: grid with rows 64px 1fr 48px */', 'display: grid;\n  grid-template-rows: 64px 1fr 48px;'],
      ['css', '/* Add: display: flex, justify-content: space-between, align-items: center */', 'display: flex;\n  justify-content: space-between;\n  align-items: center;'],
      ['css', '/* Add flex + gap */', 'display: flex; gap: 4px;'],
    ],
    why: 'The page has a plan before it has content: three rows of known heights, which is grid. The header is a line of things whose sizes come from their content, which is flex. An element can be a grid item and a flex container at once, as the header is.',
  },

  '11 ch-correct-tool': {
    checks: [
      ['The gallery is a grid of three equal columns', t => {
        t.ok(t.style(t.$('.gallery'), 'display') === 'grid', '.gallery is not a grid.')
        t.ok(columns(t, '.item') === 3, `There are ${columns(t, '.item')} pictures in the first row.`)
        t.ok(near(t.box(t.all('.item')[0]).width, t.box(t.all('.item')[2]).width), 'The columns are not equally wide.')
      }],
      ['Each caption has its icon and text side by side, level and apart', t => {
        for (const caption of t.all('.caption')) {
          t.ok(t.style(caption, 'display') === 'flex', '.caption is not a flex container.')
          checkRow(t, [...caption.children], 'The icon and text')
          t.ok(t.box(caption.children[1]).left - t.box(caption.children[0]).right >= 4, 'There is no gap between the icon and the text.')
        }
      }],
    ],
    hint: 'Ask of each: does it have rows and columns that must line up, or is it one line of things? The first is grid and the second is flex.',
    answer: [
      ['css', '/* Add: display: grid with repeat(3, 1fr) columns and gap */', 'display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;'],
      ['css', '/* Add: display: flex, align-items: center, gap: 8px */', 'display: flex;\n  align-items: center;\n  gap: 8px;'],
    ],
    why: 'In the gallery the pictures must line up down as well as across: two directions, so grid. A caption is a single line whose text can be any length: one direction, so flex.',
  },
}
