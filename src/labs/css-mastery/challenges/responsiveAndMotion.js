// Lessons 12–20: viewport units, media and container queries, fluid type, images, transitions and animations.
import { checkCentred, heldAnimation, inFirstRow, near, px, rulesSetting, transformOf } from './shared.js'

const size = (t, selector) => parseFloat(t.style(t.$(selector), 'font-size'))
const columns = (t, selector) => inFirstRow(t, t.all(selector))
const isBeside = (t, a, b) => t.box(b).left >= t.box(a).right - 1 && t.box(b).top < t.box(a).bottom

/** Checks that an element's transition names each property itself. */
function checkTransition(t, element, wanted) {
  const listed = t.style(element, 'transition-property').split(', ')
  t.ok(!listed.includes('all'), t.style(element, 'transition-duration') === '0s' ? 'There is no transition yet.' : 'The transition uses “all”. Name each property.')
  for (const property of wanted) t.ok(listed.includes(property) || listed.includes(property.replace('-color', '')), `${property} is not in the transition.`)
  t.ok(t.style(element, 'transition-duration').split(', ').every(time => parseFloat(time) > 0), 'One of the times is 0, so it would jump.')
}

const needsScrollTimeline = t => t.ok(t.win.CSS.supports('animation-timeline: scroll()'), 'This browser can\'t run scroll-driven animations yet, so the challenge can\'t be checked here. Chrome and Edge can.')

export default {
  '12 ch-hero': {
    checks: [
      ['The hero is exactly as high as the window', async t => {
        for (const height of [800, 560]) {
          await t.resize(1100, height)
          t.ok(near(t.box(t.$('.hero')).height, height), `In a window ${height}px high it is ${px(t.box(t.$('.hero')).height)}.`)
        }
      }],
      ['Its content is in the middle, both ways', t => checkCentred(t, t.$('.content'), t.$('.hero'))],
    ],
    hint: '`height: 100%` would need a parent with a height. Which unit is measured from the window instead? For the centring, use any of the ways from lesson 3.',
    answer: [
      ['css', '/* Add height: 100vh or 100dvh */', 'height: 100vh;'],
      ['css', '/* Add display and alignment to center .content */', 'display: grid;\n  place-items: center;'],
    ],
    why: '`1vh` is a hundredth of the window\'s height, whatever the parents do, so `100vh` is one screen. On phones the address bar covers part of that. `100dvh` is the height you can really see.',
  },

  '12 ch-text-sizes': {
    checks: [
      ['It looks the same as before', t => {
        for (const [tag, wanted] of [['h1', 32], ['p', 16], ['small', 12]]) t.ok(near(size(t, tag), wanted, 0.1), `${tag} is ${size(t, tag)}px. It should still be ${wanted}px.`)
      }],
      ['The sizes grow with the reader\'s own text size', t => {
        t.doc.documentElement.style.fontSize = '20px'
        for (const [tag, wanted] of [['h1', 40], ['p', 20], ['small', 15]]) t.ok(near(size(t, tag), wanted, 0.1), `With the browser's text set to 20px, ${tag} is ${size(t, tag)}px and should be ${wanted}px.`)
      }],
    ],
    hint: '`1rem` is the browser\'s own text size, normally 16px. So divide each size by 16.',
    answer: [
      ['css', 'font-size: 32px; /* convert to rem */', 'font-size: 2rem;'],
      ['css', 'font-size: 16px; /* convert to rem */', 'font-size: 1rem;'],
      ['css', 'font-size: 12px; /* convert to rem */', 'font-size: 0.75rem;'],
    ],
    why: 'On an ordinary browser nothing looks different. For someone who has set larger text because they need it, `rem` sizes follow that setting and `px` sizes ignore it.',
  },

  '13 ch-mobile-grid': {
    checks: [
      ['1 column on a phone, 2 from 640px, 4 from 1024px', async t => {
        for (const [width, wanted] of [[400, 1], [639, 1], [640, 2], [1023, 2], [1024, 4], [1300, 4]]) {
          await t.resize(width)
          t.ok(columns(t, '.product') === wanted, `At ${width}px there are ${columns(t, '.product')} in a row, not ${wanted}.`)
        }
      }],
      ['It is written mobile-first', t => t.ok(/min-width/.test(t.code('css')) && !/max-width/.test(t.code('css')), 'Start from one column and add columns with min-width queries.')],
    ],
    hint: 'The rule outside any query is for the smallest screen. Each `@media (min-width: …)` then changes only the number of columns. If two queries are true at once, which one wins?',
    answer: [
      ['css', '/* Add grid-template-columns: 1fr as the default (mobile) */', 'grid-template-columns: 1fr;'],
      ['css', '/* Add @media (min-width: 640px) for 2 columns */', '@media (min-width: 640px) {\n  .product-grid { grid-template-columns: repeat(2, 1fr); }\n}'],
      ['css', '/* Add @media (min-width: 1024px) for 4 columns */', '@media (min-width: 1024px) {\n  .product-grid { grid-template-columns: repeat(4, 1fr); }\n}'],
    ],
    why: 'At 1100px both queries are true and their selectors are equally strong, so the one written last wins. That is why mobile-first queries go from small to large.',
  },

  '13 ch-nav-responsive': {
    checks: [
      ['Below 600px the links are stacked', async t => {
        await t.resize(500)
        const links = t.all('.nav-links li').map(item => t.box(item))
        t.ok(links.every((link, i) => !i || link.top >= links[i - 1].bottom - 1), 'At 500px the links are still beside each other.')
      }],
      ['From 600px they are in a row', async t => {
        for (const width of [600, 900]) {
          await t.resize(width)
          t.ok(columns(t, '.nav-links li') === 4, `At ${width}px ${columns(t, '.nav-links li')} of the 4 links are in the first row.`)
        }
      }],
      ['It is written mobile-first', t => t.ok(/min-width/.test(t.code('css')) && !/max-width\s*:/.test(t.code('css')), 'Make the column the normal case, and switch to a row in a min-width query.')],
    ],
    hint: 'The list is a flex container already. The direction outside the query is the phone\'s, and the query only has to change the direction.',
    answer: [
      ['css', '/* Add flex-direction: column here for mobile */', 'flex-direction: column;'],
      ['css', '/* Add @media (min-width: 600px) to make links horizontal */', '@media (min-width: 600px) {\n  .nav-links { flex-direction: row; }\n}'],
    ],
    why: 'The phone layout is the simple one, so it is the default, and the wide screen gets one extra line. The gap and padding are written once and serve both.',
  },

  '14 ch-hero-fluid': {
    checks: [
      ['Never smaller than 1.75rem, never larger than 5rem', async t => {
        for (const [width, wanted] of [[300, 28], [2400, 80]]) {
          await t.resize(width)
          t.ok(near(size(t, '.hero h1'), wanted, 0.5), `In a window ${width}px wide the heading is ${px(size(t, '.hero h1'))}, not ${wanted}px.`)
        }
      }],
      ['In between it grows with the window', async t => {
        await t.resize(800)
        const smaller = size(t, '.hero h1')
        await t.resize(1200)
        const larger = size(t, '.hero h1')
        t.ok(larger > smaller && smaller > 28 && larger < 80, `At 800px it is ${px(smaller)} and at 1200px it is ${px(larger)}.`)
      }],
    ],
    hint: '`clamp` takes three values: the least, the one you would like, and the most. The middle one has to depend on the window, or nothing would move.',
    answer: [['css', '/* Replace this with a clamp() value */\n  font-size: 3rem;', 'font-size: clamp(1.75rem, 5vw, 5rem);']],
    why: '`5vw` is 5% of the window\'s width: 40px at 800px, 60px at 1200px. Where that would be under 28px or over 80px, `clamp` gives the limit instead. One line does the work of several media queries.',
  },

  '14 ch-fluid-system': {
    checks: [
      ['The three variables are set, each with clamp()', t => {
        for (const name of ['--text-sm', '--text-base', '--text-xl']) t.ok(/clamp\(/.test(t.style(t.doc.documentElement, name)), `${name} is “${t.style(t.doc.documentElement, name).trim()}”.`)
      }],
      ['The heading, paragraph and small text each use theirs', t => {
        for (const [tag, name] of [['h1', '--text-xl'], ['p', '--text-base'], ['small', '--text-sm']]) {
          t.doc.documentElement.style.setProperty(name, '33px')
          t.ok(size(t, tag) === 33, `Changing ${name} doesn't change ${tag}.`)
        }
      }],
      ['The heading is larger in a wide window, and the sizes are in order', async t => {
        await t.resize(400)
        const small = size(t, 'h1')
        await t.resize(1600)
        t.ok(size(t, 'h1') > small, `The heading is ${px(small)} at 400px and ${px(size(t, 'h1'))} at 1600px.`)
        t.ok(size(t, 'h1') > size(t, 'p') && size(t, 'p') > size(t, 'small'), 'The heading should be the largest and the small text the smallest.')
      }],
    ],
    hint: 'A variable can hold any value, a whole `clamp(…)` included. `var(--name)` puts it to use. Give `--text-sm` and `--text-base` a small range and `--text-xl` a wide one.',
    answer: [
      ['css', '/* --text-sm: clamp(...)  */', '--text-sm: clamp(0.75rem, 1.5vw, 0.875rem);'],
      ['css', '/* --text-base: clamp(...) */', '--text-base: clamp(1rem, 2vw, 1.125rem);'],
      ['css', '/* --text-xl: clamp(...) */', '--text-xl: clamp(1.75rem, 5vw, 3.5rem);'],
      ['css', '/* font-size: var(--text-xl); */', 'font-size: var(--text-xl);'],
      ['css', '/* font-size: var(--text-base); */', 'font-size: var(--text-base);'],
      ['css', '/* font-size: var(--text-sm); */', 'font-size: var(--text-sm);'],
    ],
    why: 'All the sizes of the site are now in one place. Every heading that uses `--text-xl` follows when you change that line, so the pages can\'t drift apart.',
  },

  '15 ch-card-image': {
    checks: [
      ['The picture\'s frame is 3 to 2 at any width', async t => {
        for (const width of [1100, 500]) {
          await t.resize(width)
          const box = t.box(t.$('.card-img-wrapper'))
          t.ok(near(box.width / box.height, 1.5, 0.02), `In a window ${width}px wide it is ${px(box.width)} by ${px(box.height)}, which is ${(box.width / box.height).toFixed(2)} to 1.`)
        }
      }],
      ['The picture fills the frame', t => {
        const [image, frame] = [t.box(t.$('.card-img')), t.box(t.$('.card-img-wrapper'))]
        t.ok(near(image.width, frame.width) && near(image.height, frame.height, 2), `The frame is ${px(frame.width)} by ${px(frame.height)} and the picture ${px(image.width)} by ${px(image.height)}.`)
      }],
      ['The circle is round: nothing is stretched', t => t.ok(t.style(t.$('.card-img'), 'object-fit') === 'cover', `object-fit is ${t.style(t.$('.card-img'), 'object-fit')}.`)],
    ],
    hint: 'The frame gets the shape, the picture gets the height of its frame, and `object-fit` says what to do when their shapes differ. Which value fills the frame and cuts off what is left over?',
    answer: [
      ['css', '/* Add aspect-ratio: 3 / 2 here */', 'aspect-ratio: 3 / 2;'],
      ['css', 'height: 200px; /* Replace this fixed height with aspect-ratio on the wrapper */', 'height: 100%;'],
      ['css', '/* Add object-fit: cover here */', 'object-fit: cover;'],
    ],
    why: 'The picture is square and the frame is 3 to 2, so something has to give. By default the picture is squashed. `cover` keeps its shape, makes it large enough to fill the frame, and cuts off the top and bottom.',
  },

  '15 ch-gallery': {
    checks: [
      ['Every photo is square at any width', async t => {
        for (const width of [1100, 420]) {
          await t.resize(width)
          const box = t.box(t.$('.photo'))
          t.ok(near(box.width, box.height), `In a window ${width}px wide a photo is ${px(box.width)} by ${px(box.height)}.`)
        }
      }],
      ['The circles are round: nothing is stretched', t => t.ok(t.style(t.$('.photo'), 'object-fit') === 'cover', `object-fit is ${t.style(t.$('.photo'), 'object-fit')}.`)],
    ],
    hint: 'The grid already sets the width. `aspect-ratio` works the height out from it. These pictures are twice as wide as they are high, so what should happen to the extra width?',
    answer: [
      ['css', '/* Add aspect-ratio: 1 / 1 to make each cell square */', 'aspect-ratio: 1 / 1;'],
      ['css', '/* Add object-fit: cover so image fills the square */', 'object-fit: cover;'],
    ],
    why: 'You can\'t write the height in pixels, because the grid keeps changing the width. A ratio follows it. `aspect-ratio` alone would squash the wide pictures into squares, and `cover` cuts off their sides instead.',
  },

  '16 ch-card-cq': {
    checks: [
      ['In the wide space the picture is beside the text, in the narrow one above it', t => {
        const [wide, narrow] = [t.$('.wide'), t.$('.narrow')]
        t.ok(isBeside(t, t.$('.card-img', wide), t.$('.card-body', wide)), 'In the wide space the text is still below the picture.')
        t.ok(t.box(t.$('.card-body', narrow)).top >= t.box(t.$('.card-img', narrow)).bottom - 1, 'In the narrow space the text is not below the picture.')
      }],
      ['The picture can still be seen beside the text', t => t.ok(t.box(t.$('.wide .card-img')).width >= 60, `It is ${px(t.box(t.$('.wide .card-img')).width)} wide. In a row, an empty box needs a width of its own.`)],
      ['It depends on the space, not on the window', async t => {
        t.$('.wide').style.maxWidth = '300px'
        await t.tick()
        t.ok(!isBeside(t, t.$('.wide .card-img'), t.$('.wide .card-body')), 'The window is still wide but the space is now 300px, and the text stays beside the picture.')
      }],
    ],
    hint: 'First the wrapper has to say “measure me”: `container-type`. Then `@container (min-width: 400px)` works like a media query, but asks about the wrapper. In a row, the picture needs a width.',
    answer: [
      ['css', '/* Add container-type: inline-size here */', 'container-type: inline-size;'],
      ['css', '/* Add @container (min-width: 400px) to switch to row layout */', '@container (min-width: 400px) {\n  .card { flex-direction: row; }\n  .card-img { width: 160px; height: auto; }\n}'],
    ],
    why: 'Both cards are in the same window, so a media query could only treat them alike. A container query asks how much room this card has, so the same card works in a sidebar and in the main column.',
  },

  '16 ch-responsive-widget': {
    checks: [
      ['Side by side in the wide box, stacked in the narrow one', t => {
        t.ok(isBeside(t, t.$('.ctx-wide .widget-number'), t.$('.ctx-wide .widget-label')), 'In the wide box the label is still below the number.')
        t.ok(!isBeside(t, t.$('.ctx-narrow .widget-number'), t.$('.ctx-narrow .widget-label')), 'In the narrow box they are side by side.')
      }],
      ['Making the narrow box wide changes its widget', async t => {
        t.$('.ctx-narrow').style.width = '420px'
        await t.tick()
        t.ok(isBeside(t, t.$('.ctx-narrow .widget-number'), t.$('.ctx-narrow .widget-label')), 'At 420px it is still stacked. Is .ctx-narrow a container too?')
      }],
    ],
    hint: 'A widget can\'t ask about itself, only about a box around it. Both boxes need `container-type`. The query then changes `.widget`.',
    answer: [
      ['css', 'padding: 16px;\n  /* Add container-type here */\n}\n\n.ctx-wide', 'padding: 16px;\n  container-type: inline-size;\n}\n\n.ctx-wide'],
      ['css', '  /* Add container-type here */\n}\n\n/* Default', '  container-type: inline-size;\n}\n\n/* Default'],
      ['css', '/* Add @container (min-width: 300px) for side-by-side layout */', '@container (min-width: 300px) {\n  .widget { flex-direction: row; align-items: baseline; }\n}'],
    ],
    why: 'If an element could query its own width, changing its layout could change its width, which would change the answer, round and round. So the question always goes to a box around it, whose width doesn\'t depend on what is inside.',
  },

  '17 ch-button': {
    checks: [
      ['Pointing at the button darkens it, enlarges it a little and gives it a bigger shadow', t => {
        const button = t.$('.btn')
        const look = () => ({ background: t.style(button, 'background-color'), shadow: t.style(button, 'box-shadow'), scale: transformOf(t, button).scale })
        const before = look()
        t.hover(button)
        const after = look()
        t.ok(after.background !== before.background, 'The background stays the same.')
        t.ok(after.scale > 1 && after.scale <= 1.3, after.scale > 1.3 ? 'It gets much too large.' : 'It doesn\'t get any larger.')
        t.ok(after.shadow !== before.shadow, 'The shadow stays the same.')
      }],
      ['All three change smoothly, each named in the transition', t => checkTransition(t, t.$('.btn'), ['background-color', 'transform', 'box-shadow'])],
    ],
    hint: 'The `transition` goes on `.btn`, not on `.btn:hover`: there it would only work on the way in. It takes several entries with commas between them: a property, a time and a curve each.',
    answer: [
      ['css', '/* Add transition here — list properties explicitly, no "all" */', 'transition: background-color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;'],
      ['css', '/* Add hover styles: darker background, slight scale, larger shadow */', 'background: #2563eb;\n  transform: scale(1.05);\n  box-shadow: 0 8px 24px rgba(0,0,0,0.35);'],
    ],
    why: '`:hover` only says how the button should look. The transition says how to get there, both ways, because it is on the button itself. Naming the properties means nothing else ever starts to move by accident.',
  },

  '17 ch-card-hover': {
    checks: [
      ['Pointing at the card lifts it and enlarges its shadow', t => {
        const card = t.$('.card')
        const shadow = t.style(card, 'box-shadow')
        t.hover(card)
        t.ok(transformOf(t, card).y < 0, transformOf(t, card).y > 0 ? 'It goes down. Up is negative.' : 'It doesn\'t move.')
        t.ok(t.style(card, 'box-shadow') !== shadow, 'The shadow stays the same.')
      }],
      ['Both change smoothly, each named in the transition', t => checkTransition(t, t.$('.card'), ['transform', 'box-shadow'])],
    ],
    hint: 'On a page, y grows downwards, so “up” is a negative number. The transition goes on `.card`, and the two new values on `.card:hover`.',
    answer: [
      ['css', '/* Add transition here */', 'transition: transform 0.2s ease, box-shadow 0.2s ease;'],
      ['css', '/* Add transform: translateY() and box-shadow here */', 'transform: translateY(-6px);\n  box-shadow: 0 12px 28px rgba(0,0,0,0.4);'],
    ],
    why: 'A thing that is higher up throws a larger, softer shadow, so the two changes together look like lifting. `transform` moves the picture of the card without moving its place in the page, so nothing around it shifts.',
  },

  '18 ch-spinner': {
    checks: [
      ['It is a ring with one side in another colour', t => {
        const sides = ['top', 'right', 'bottom', 'left']
        const spinner = t.$('.spinner')
        t.ok(sides.every(side => parseFloat(t.style(spinner, `border-${side}-width`)) >= 2), 'It needs a border of 2px or more on every side.')
        t.ok(new Set(sides.map(side => t.style(spinner, `border-${side}-color`))).size > 1, 'All four sides are the same colour, so nobody could see it turn.')
      }],
      ['It turns a full circle, for ever, at an even pace', t => {
        const { at, iterations } = heldAnimation(t, t.$('.spinner'), 'The spinner')
        t.ok(iterations === Infinity, `It stops after ${iterations} turn(s).`)
        const seen = [0.25, 0.5, 0.75].map(part => { at(part); return (transformOf(t, t.$('.spinner')).turned + 360) % 360 })
        t.ok([90, 180, 270].every((wanted, i) => near(seen[i], wanted, 3)) || [270, 180, 90].every((wanted, i) => near(seen[i], wanted, 3)),
          `A quarter, half and three quarters of the way through it has turned ${seen.join('°, ')}°. It should be 90°, 180°, 270°.`)
      }],
    ],
    hint: '`@keyframes` needs only a `to`: the start is how the spinner looks anyway. The default curve speeds up and slows down on every turn. Which word asks for a steady speed?',
    answer: [
      ['css', '/* Define @keyframes here */', '@keyframes spin {\n  to { transform: rotate(360deg); }\n}'],
      ['css', '/* Add border styling: most border dark, one side colored */', 'border: 5px solid #334155;\n  border-top-color: #3b82f6;'],
      ['css', '/* Add animation: ... linear infinite */', 'animation: spin 0.8s linear infinite;'],
    ],
    why: '360° looks exactly like 0°, so the jump back to the start can\'t be seen, and the turning seems endless. That only works with `linear`: any other curve would slow down at the join and give it away.',
  },

  '18 ch-entrance': {
    checks: [
      ['The card starts invisible, 30px lower', t => {
        heldAnimation(t, t.$('.card'), 'The card').at(0)
        t.ok(near(Number(t.style(t.$('.card'), 'opacity')), 0, 0.02), `At the start its opacity is ${t.style(t.$('.card'), 'opacity')}.`)
        t.ok(near(transformOf(t, t.$('.card')).y, 30), `At the start it is ${px(transformOf(t, t.$('.card')).y)} below its place.`)
      }],
      ['It runs once, and the card stays, fully visible and in its place', t => {
        const { animation, iterations } = heldAnimation(t, t.$('.card'), 'The card')
        t.ok(iterations === 1, 'It repeats.')
        t.ok(['forwards', 'both'].includes(animation.effect.getTiming().fill), 'Nothing tells the card to keep its last frame.')
        animation.finish()
        t.ok(t.style(t.$('.card'), 'opacity') === '1' && near(transformOf(t, t.$('.card')).y, 0), 'At the end it is not fully visible, or not in its place.')
      }],
    ],
    hint: 'Two keyframes, `from` and `to`, with two properties each. After the last frame an element normally goes back to its own styles. The word that keeps the last frame goes in the `animation` line too.',
    answer: [
      ['css', '/* Define @keyframes here */', '@keyframes fadeUp {\n  from { opacity: 0; transform: translateY(30px); }\n  to { opacity: 1; transform: translateY(0); }\n}'],
      ['css', '/* Add the animation here: once, and keeping its last frame */', 'animation: fadeUp 0.5s ease-out forwards;'],
    ],
    why: 'Both properties run on one clock, so they stay together. `ease-out` starts fast and lands softly, which suits something arriving. `forwards` keeps the last frame. It matters most when the card\'s own style is `opacity: 0`: without it the card would vanish again.',
  },

  '19 ch-replace-position': {
    checks: [
      ['The box still slides 200px to the right and back', t => {
        const { at, iterations } = heldAnimation(t, t.$('.box'), 'The box')
        const left = part => { at(part); return t.box(t.$('.box')).left }
        const moved = left(0.9999) - left(0)
        t.ok(near(moved, 200, 2), `It moves ${px(moved)}.`)
        t.ok(iterations === Infinity && near(left(1.9999), left(0), 2), 'It should go back again and never stop.')
      }],
      ['Only transform changes, so the browser has no layout to do', t => {
        const { animation } = heldAnimation(t, t.$('.box'), 'The box')
        const moving = new Set(animation.effect.getKeyframes().flatMap(frame => Object.keys(frame)))
        for (const name of ['marginLeft', 'left', 'width', 'paddingLeft', 'right']) t.ok(!moving.has(name), `The keyframes still change ${name}.`)
        t.ok(moving.has('transform') || moving.has('translate'), 'The keyframes don\'t use transform.')
      }],
    ],
    hint: 'Same start, same distance, another property. If you give the keyframes a better name, change it in the `animation` line too.',
    answer: [
      ['css', '/* BAD: Replace this with a transform animation */\n@keyframes badSlide {\n  from { margin-left: 0; }\n  to   { margin-left: 200px; }\n}', '@keyframes slide {\n  from { transform: translateX(0); }\n  to   { transform: translateX(200px); }\n}'],
      ['css', '/* Replace badSlide with a transform-based animation */\n  animation: badSlide', 'animation: slide'],
    ],
    why: 'A new margin can move everything around the box, so the browser works out the whole layout again for every frame. A transform only moves the finished picture of the box, which the graphics card can do by itself.',
  },

  '19 ch-accessible-animation': {
    checks: [
      ['The ball only gets its animation inside the media query', t => {
        const found = rulesSetting(t, t.$('.ball'), 'animation-name')
        t.ok(found.length, 'Nothing animates the ball any more.')
        for (const { inside } of found) {
          t.ok(inside.some(rule => /prefers-reduced-motion:\s*no-preference/.test(rule.conditionText ?? '')), 'A rule outside @media (prefers-reduced-motion: no-preference) still animates the ball.')
        }
      }],
      ['It still bounces for everyone else', t => {
        if (!t.win.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
        const { at } = heldAnimation(t, t.$('.ball'), 'The ball')
        at(0.5)
        t.ok(transformOf(t, t.$('.ball')).y < -20, 'It no longer goes up 30px.')
      }],
      ['The ball itself is there either way', t => {
        const box = t.box(t.$('.ball'))
        t.ok(near(box.width, 56) && rulesSetting(t, t.$('.ball'), 'width').some(({ inside }) => !inside.length), 'Its size should stay outside the query, or it disappears for people who want less motion.')
      }],
    ],
    hint: 'Only the movement goes into the query. Inside `@media … { }` write a new `.ball` rule with just the `animation` line. Size and colour stay where they are.',
    answer: [
      ['css', '  /* Move this animation property inside the media query too */\n  animation: bounce 0.6s ease-in-out infinite;\n}', '}\n\n@media (prefers-reduced-motion: no-preference) {\n  .ball { animation: bounce 0.6s ease-in-out infinite; }\n}'],
      ['css', '/* Move this inside the correct prefers-reduced-motion media query */', '/* Keyframes do nothing until an animation uses them */'],
    ],
    why: 'For some people movement on a screen causes dizziness or sickness, and their system has a setting for it. Written this way round, no motion is the default, and it is only added for people who haven\'t asked for less.',
  },

  '20 ch-progress-bar': {
    checks: [
      ['The bar is empty at the top, half full halfway and full at the bottom', async t => {
        needsScrollTimeline(t)
        await t.resize(1000, 400)
        const [bar, page] = [t.$('.progress-bar'), t.doc.documentElement]
        const furthest = page.scrollHeight - page.clientHeight
        for (const part of [0, 0.5, 1]) {
          await t.scrollTo(furthest * part)
          const filled = t.box(bar).width / page.clientWidth
          t.ok(near(filled, part, 0.04), `Scrolled ${part * 100}% of the way, the bar is ${Math.round(filled * 100)}% full.`)
        }
      }],
      ['It stays at the top of the window', async t => {
        await t.resize(1000, 400)
        await t.scrollTo(200)
        const box = t.box(t.$('.progress-bar'))
        t.ok(near(box.top, 0) && box.height > 0, 'It has scrolled away.')
      }],
    ],
    hint: 'Write an ordinary animation from no width to full width. Then swap its clock: `animation-timeline` says what drives it. The bar should follow the scrolling exactly, so which curve does it need?',
    answer: [
      ['css', '/* Define @keyframes for the progress fill */', '@keyframes fill {\n  from { width: 0%; }\n  to { width: 100%; }\n}'],
      ['css', '/* Add animation-timeline: scroll() here */', 'animation: fill linear;\n  animation-timeline: scroll();'],
    ],
    why: 'Time normally moves an animation from 0% to 100%. With `scroll()`, how far the page is scrolled does. `animation-timeline` has to come after `animation`, because the short form sets the clock back to normal.',
  },

  '20 ch-reveal': {
    checks: [
      ['Each section is invisible before it comes in', async t => {
        needsScrollTimeline(t)
        for (const [i, section] of t.all('.section').entries()) {
          await t.scrollTo(0)
          await t.scrollTo(t.box(section).top - 800 - 5)
          t.ok(Number(t.style(section, 'opacity')) < 0.1, `Section ${i + 1} has an opacity of ${t.style(section, 'opacity')} while it is still below the window.`)
        }
      }],
      ['Each is fully visible by the middle of the window', async t => {
        needsScrollTimeline(t)
        for (const [i, section] of t.all('.section').entries()) {
          section.scrollIntoView({ block: 'center', behavior: 'instant' })
          await t.scrollTo(t.win.scrollY)
          t.ok(Number(t.style(section, 'opacity')) > 0.95, `Section ${i + 1} has an opacity of ${Number(t.style(section, 'opacity')).toFixed(2)} there. Let the animation end earlier, with animation-range.`)
        }
      }],
    ],
    hint: '`view()` follows one element through the window, from coming in at the bottom to leaving at the top. By default it takes that whole journey. `animation-range: entry …` keeps it to the coming in.',
    answer: [
      ['css', '/* Define @keyframes for the reveal animation */', '@keyframes reveal {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}'],
      ['css', '/* Add animation-timeline: view() here */', 'animation: reveal linear both;\n  animation-timeline: view();\n  animation-range: entry 0% entry 100%;'],
    ],
    why: 'Each section has its own clock, which starts when its top edge comes into the window. `entry 100%` is when all of it is in, so it is complete before you read it. `both` keeps it at 0 before and at 1 after.',
  },
}
