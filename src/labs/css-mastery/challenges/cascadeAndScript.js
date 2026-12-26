// Lessons 21–29: specificity, variables, layers, modern selectors, native HTML, and CSS driven by JavaScript.
import { checkColour, near, noImportant, px, rulesSetting, transformOf } from './shared.js'

const classes = (t, selector, name) => t.all(selector).map(element => element.classList.contains(name))

/** The name of the layer a rule is in, or null. */
const layerOf = ({ inside }) => inside.find(rule => rule.constructor.name === 'CSSLayerBlockRule')?.name ?? null

export default {
  '21 ch-override': {
    checks: [
      ['The text is green, #10b981', t => checkColour(t, t.$('#box'), '#10b981', 'The text')],
      ['The .highlight rule is what makes it green', t => {
        const green = rulesSetting(t, t.$('#box'), 'color').filter(({ rule }) => rule.selectorText.includes('.highlight'))
        t.ok(green.length, 'No rule with .highlight in it sets the colour.')
        t.$('#box').classList.remove('highlight')
        checkColour(t, t.$('#box'), 'red', 'Without the highlight class, the text')
      }],
      noImportant,
    ],
    hint: 'No number of classes beats one ID, so `.container .highlight` still loses. The selector has to have an ID in it as well: which ID does this element have?',
    answer: [['css', '.highlight { color: #94a3b8; }', '#box.highlight { color: #10b981; }']],
    why: '`#box` scores (0,1,0,0). `#box.highlight` scores (0,1,1,0): the same in the ID column and one more in the class column. `.container .highlight` is (0,0,2,0) and loses at the first column that differs. Having to do this is the reason not to style by ID.',
  },

  '21 ch-flat': {
    checks: [
      ['The buttons look the same as before', t => {
        for (const [name, colour] of [['.primary', '#3b82f6'], ['.danger', '#ef4444']]) {
          const button = t.all('button').find(one => t.text(one) === (name === '.primary' ? 'Save' : 'Delete'))
          checkColour(t, button, colour, `The background of ${t.text(button)}`, 'background-color')
          t.ok(t.style(button, 'padding-left') === '24px' && t.style(button, 'border-top-left-radius') === '6px' && t.style(button, 'border-top-width') === '0px', `${t.text(button)} has lost its padding, corners or missing border.`)
        }
      }],
      ['Every rule for them is a single class', t => {
        for (const button of t.all('button')) {
          for (const { rule } of rulesSetting(t, button, 'background-color').concat(rulesSetting(t, button, 'padding-left'))) {
            for (const part of rule.selectorText.split(',')) t.ok(/^\s*\.[\w-]+\s*$/.test(part), `“${rule.selectorText}” is more than one class.`)
          }
        }
      }],
    ],
    hint: 'The buttons already have three classes between them: `btn`, `primary` and `danger`. What both share can go in one rule, and each colour in its own.',
    answer: [['css', `/* Refactor these to flat single-class selectors */
.card .actions button.primary { background: #3b82f6; color: white; border: none; padding: 12px 24px; border-radius: 6px; font-size: 1rem; cursor: pointer; }
.card .actions button.danger { background: #ef4444; color: white; border: none; padding: 12px 24px; border-radius: 6px; font-size: 1rem; cursor: pointer; }`, `.btn { color: white; border: none; padding: 12px 24px; border-radius: 6px; font-size: 1rem; cursor: pointer; }
.primary { background: #3b82f6; }
.danger { background: #ef4444; }`]],
    why: '`.card .actions button.primary` needs a card and an actions bar around the button, and it is hard to override. A single class works anywhere on the page, and any later class can change it.',
  },

  '22 ch-tokens': {
    checks: [
      ['The card looks the same as before', t => {
        checkColour(t, t.$('.card'), '#1e293b', 'The card', 'background-color')
        checkColour(t, t.$('.card-title'), '#8b5cf6', 'The heading')
        checkColour(t, t.$('.card-body'), '#94a3b8', 'The paragraph')
        checkColour(t, t.$('.card-btn'), '#8b5cf6', 'The button', 'background-color')
      }],
      ['Changing a variable changes everything that uses it', t => {
        for (const [name, uses] of [['--surface', [['.card', 'background-color']]], ['--accent', [['.card-title', 'color'], ['.card-btn', 'background-color']]], ['--muted', [['.card-body', 'color']]]]) {
          t.ok(t.style(t.doc.documentElement, name).trim(), `${name} isn't set on :root.`)
          t.doc.documentElement.style.setProperty(name, 'rgb(1, 2, 3)')
          for (const [selector, property] of uses) t.ok(t.style(t.$(selector), property) === 'rgb(1, 2, 3)', `Changing ${name} doesn't change the ${property} of ${selector}.`)
        }
      }],
    ],
    hint: 'A variable is a property whose name starts with two dashes. Set the three in `:root { }`, then put `var(--name)` wherever that colour is written. The purple is there twice.',
    answer: [
      ['css', '/* Extract these colors to :root custom properties */', ':root {\n  --surface: #1e293b;\n  --accent: #8b5cf6;\n  --muted: #94a3b8;\n}\n'],
      ['css', '.card { background: #1e293b;', '.card { background: var(--surface);'],
      ['css', '.card-title { color: #8b5cf6;', '.card-title { color: var(--accent);'],
      ['css', '.card-body { color: #94a3b8;', '.card-body { color: var(--muted);'],
      ['css', '.card-btn { background: #8b5cf6;', '.card-btn { background: var(--accent);'],
    ],
    why: 'The names say what a colour is for, not what it looks like. A new brand colour is now one change: the heading and the button read the same variable, so one can\'t be forgotten.',
  },

  '22 ch-scope': {
    checks: [
      ['The second card\'s bar is purple and the first is still blue', t => {
        const [first, second] = t.all('.card-accent-bar')
        checkColour(t, second, '#7c3aed', 'The second bar', 'background-color')
        checkColour(t, first, '#3b82f6', 'The first bar', 'background-color')
      }],
      ['It is done by changing the variable for that card', t => {
        t.$('.variant').style.setProperty('--card-accent', 'rgb(1, 2, 3)')
        t.ok(t.style(t.all('.card-accent-bar')[1], 'background-color') === 'rgb(1, 2, 3)', 'The bar should go on reading --card-accent.')
        t.ok(rulesSetting(t, t.$('.variant'), '--card-accent').some(({ rule }) => rule.selectorText.includes('.variant')), 'Set --card-accent in a .variant rule.')
      }],
    ],
    hint: 'A variable can be set on any element, not only on `:root`, and everything inside that element sees the new value.',
    answer: [['css', '/* Add your .variant rule here */', '.variant { --card-accent: #7c3aed; }']],
    why: 'Variables are inherited. The bar asks for `--card-accent` and gets it from the nearest element around it that sets it: `.variant` for the second card, `:root` for the first. The rule for the bar never changes.',
  },

  '23 ch-layer-fix': {
    checks: [
      ['The highlighted paragraph is yellow, and the other one isn\'t', t => {
        checkColour(t, t.$('.highlight'), '#fbbf24', 'The highlighted paragraph')
        checkColour(t, t.$('.article p'), '#94a3b8', 'The normal paragraph')
      }],
      ['The selectors are as they were, each in its layer', t => {
        for (const [selector, layer] of [['.article p', 'components'], ['.highlight', 'utilities']]) {
          const found = t.rules().find(({ rule }) => rule.selectorText === selector)
          t.ok(found, `There is no rule for “${selector}” any more.`)
          t.ok(layerOf(found) === layer, `“${selector}” is ${layerOf(found) ? `in the layer ${layerOf(found)}` : 'in no layer'}, not in ${layer}.`)
        }
      }],
      noImportant,
    ],
    hint: 'One line sets the order of the layers, weakest first. Then wrap each group of rules in `@layer name { }`. A rule that you leave outside every layer beats them all.',
    answer: [
      ['css', '/* Wrap these in @layer components and @layer utilities */\n.article p', '@layer components, utilities;\n\n@layer components {\n.article p'],
      ['css', 'padding: 16px; border-radius: 8px; }\n\n.highlight { color: #fbbf24; }', 'padding: 16px; border-radius: 8px; }\n}\n\n@layer utilities {\n.highlight { color: #fbbf24; }\n}'],
    ],
    why: 'The browser compares layers before it looks at specificity. `utilities` is named last, so anything in it beats anything in `components`, even one class against a class and an element.',
  },

  '23 ch-reset-layer': {
    checks: [
      ['The rules for ul and a are in a layer called reset', t => {
        for (const selector of ['ul', 'a']) {
          const found = t.rules().find(({ rule }) => rule.selectorText === selector)
          t.ok(found && layerOf(found) === 'reset', `The rule for “${selector}” is ${found ? 'not in @layer reset' : 'gone'}.`)
        }
      }],
      ['The menu still looks like a menu', t => {
        t.ok(t.style(t.$('.nav'), 'list-style-type') === 'none' && t.style(t.$('.nav'), 'display') === 'flex', 'The bullets are back, or the links are no longer in a row.')
        checkColour(t, t.$('.nav a'), '#94a3b8', 'A link')
        t.ok(t.style(t.$('.nav a'), 'text-decoration-line') === 'none', 'The links are underlined.')
      }],
      ['Even a strong rule in reset can\'t beat .nav', t => {
        const { rule, inside } = t.rules().find(({ rule }) => rule.selectorText === 'a')
        const parent = inside.at(-1) ?? rule.parentStyleSheet
        parent.insertRule('html body ul.nav li a { color: rgb(1, 2, 3) }', parent.cssRules.length)
        t.ok(t.style(t.$('.nav a'), 'color') !== 'rgb(1, 2, 3)', 'I put a rule with a very strong selector beside the one for a, and it won. The reset layer should come first in the order.')
      }],
      noImportant,
    ],
    hint: 'Name both layers in one line at the top, the weaker first. Then wrap the reset rules in one and the `.nav` rules in the other.',
    answer: [
      ['css', '/* Wrap these in @layer reset */\nul', '@layer reset, components;\n\n@layer reset {\nul'],
      ['css', 'a { color: blue; text-decoration: underline; }\n\n/* Wrap these in @layer components */', 'a { color: blue; text-decoration: underline; }\n}\n\n@layer components {'],
      ['css', '.nav a:hover { background: #1e293b; color: #f1f5f9; }', '.nav a:hover { background: #1e293b; color: #f1f5f9; }\n}'],
    ],
    why: 'Nothing looks different today, because `.nav a` already beat `a`. The difference is a promise: whatever anyone adds to the reset later, however strong its selector, the components win.',
  },

  '24 ch-has': {
    checks: [
      ['An empty or broken address leaves the group as it is', async t => {
        for (const typed of ['', 'you@']) {
          await t.type(t.$('input'), typed)
          t.settle()
          t.ok(t.colour(t.$('.form-group'), 'border-top-color') !== 'green', `With “${typed}” in the box the border is already green.`)
        }
      }],
      ['A good address makes the background and border green', async t => {
        await t.type(t.$('input'), 'you@example.com')
        t.settle()
        t.ok(t.colour(t.$('.form-group'), 'border-top-color') === 'green', `The border is ${t.style(t.$('.form-group'), 'border-top-color')}.`)
        t.ok(t.colour(t.$('.form-group'), 'background-color') === 'green', `The background is ${t.style(t.$('.form-group'), 'background-color')}.`)
      }],
    ],
    hint: 'You want to style the group because of something inside it, which only `:has()` can do. In the brackets goes a selector for the input when its value is good.',
    answer: [['css', '/* Add :has() rule to show success state */', '.form-group:has(input:valid) {\n  background: #10b98120;\n  border-color: #10b981;\n}']],
    why: 'The browser checks the address itself and marks the input `:valid`. `:has()` lets the box around it react, with no JavaScript. The input is `required`: without that, an empty box would count as valid too.',
  },

  '24 ch-is-where': {
    checks: [
      ['Headings 1 and 3 are blue and the special one is purple', t => {
        checkColour(t, t.$('h1'), '#38bdf8', 'Heading 1')
        checkColour(t, t.$('h3'), '#38bdf8', 'Heading 3')
        checkColour(t, t.$('.special'), '#7c3aed', 'The special heading')
      }],
      ['One rule does all three', t => {
        const found = ['h1', 'h2', 'h3'].map(tag => rulesSetting(t, t.$(tag), 'margin-bottom').filter(({ rule }) => rule.selectorText !== '*').map(({ rule }) => rule))
        t.ok(new Set(found.flat()).size === 1, `There are ${new Set(found.flat()).size} rules for the margin of the headings.`)
      }],
      ['That rule has no strength at all', t => {
        t.doc.styleSheets[0].insertRule('h1 { color: rgb(1, 2, 3) }', 0)
        t.ok(t.style(t.$('h1'), 'color') === 'rgb(1, 2, 3)', 'I put h1 { color: … } at the very top of your CSS and your rule still won. With zero specificity it would lose to any selector, wherever that is written.')
      }],
    ],
    hint: '`:is()` and `:where()` take the same list of selectors. They differ in one thing: how strong the result is.',
    answer: [['css', `/* Make these three rules one, with no strength */
h1 { color: #38bdf8; margin: 0 0 12px; }
h2 { color: #38bdf8; margin: 0 0 12px; }
h3 { color: #38bdf8; margin: 0 0 12px; }`, ':where(h1, h2, h3) { color: #38bdf8; margin: 0 0 12px; }']],
    why: '`:is(h1, h2, h3)` is as strong as an element selector. `:where(h1, h2, h3)` matches the same headings with a strength of (0,0,0,0), so any other rule of yours beats it. That is what you want of a default.',
  },

  '25 ch-dialog': {
    checks: [
      ['Open shows a dark dialog with round corners and light text', async t => {
        await t.click(t.button('Open'))
        const dialog = t.$('dialog')
        checkColour(t, dialog, '#1e293b', 'The dialog', 'background-color')
        t.ok(t.style(dialog, 'border-top-left-radius') === '12px', `Its corners are ${t.style(dialog, 'border-top-left-radius')}.`)
        t.ok(t.colour(dialog) === 'white', `Its text is ${t.style(dialog, 'color')}.`)
      }],
      ['The page behind it is darkened, but still there', async t => {
        await t.click(t.button('Open'))
        const alpha = Number(t.style(t.$('dialog'), 'background-color', '::backdrop').match(/[\d.]+(?=\)$)/)?.[0])
        t.ok(alpha >= 0.3 && alpha < 1 && t.colour(t.$('dialog'), 'background-color', '::backdrop') === 'black', `The backdrop is ${t.style(t.$('dialog'), 'background-color', '::backdrop')}. Use a dark colour that you can see through, at 0.3 or more.`)
      }],
      ['The close button is blue, and closes it', async t => {
        await t.click(t.button('Open'))
        t.ok(t.colour(t.$('.close-btn'), 'background-color') === 'blue', `Its background is ${t.style(t.$('.close-btn'), 'background-color')}.`)
        await t.click(t.$('.close-btn'))
        t.ok(!t.$('dialog').open, 'The dialog stays open.')
      }],
    ],
    hint: '`dialog` is an ordinary element, so style it by its name. The layer behind it is a part of the dialog that isn\'t in the HTML. You reach it with two colons.',
    answer: [['css', '/* Style the dialog and its backdrop */', 'dialog { background: #1e293b; color: white; border: none; border-radius: 12px; padding: 28px; }\ndialog::backdrop { background: rgba(0, 0, 0, 0.7); }\n.close-btn { background: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 6px; }']],
    why: 'The browser does the hard parts of a dialog: it goes in front of everything, keeps the Tab key inside and closes on Escape. All that was missing was its looks.',
  },

  '25 ch-details': {
    checks: [
      ['The questions are bold, with a + beside them', t => {
        for (const summary of t.all('summary')) {
          t.ok(Number(t.style(summary, 'font-weight')) >= 600, 'The question is not bold.')
          t.ok(iconOf(t, summary), 'There is no + made with ::before or ::after.')
        }
      }],
      ['Opening one turns its + into a ×', async t => {
        const [first, second] = t.all('summary')
        t.ok(iconOf(t, first), 'There is no + made with ::before or ::after.')
        await t.click(first)
        t.settle()
        t.ok(Math.abs(transformOf(t, first, iconOf(t, first)).turned) % 90 === 45, `The + of the open question has turned ${transformOf(t, first, iconOf(t, first)).turned}°. At 45° it looks like a ×. An inline box can't turn: use inline-block or flex.`)
        t.ok(transformOf(t, second, iconOf(t, second)).turned === 0, 'The + of the closed question has turned too.')
      }],
      ['The answer has space around it', async t => {
        await t.click(t.$('summary'))
        const [answer, box] = [t.box(t.$('details p')), t.box(t.$('details'))]
        const space = answer.left - box.left + parseFloat(t.style(t.$('details p'), 'padding-left'))
        t.ok(space >= 8, `There are ${px(space)} to the left of the answer.`)
      }],
    ],
    hint: '`summary::after` with a `content` makes the +. The browser puts an `open` attribute on the `details` it has opened, so `details[open] summary::after` is the icon of an open one. How far must a + turn to look like a ×?',
    answer: [['css', '/* Style details as an accordion with open/close icon */', `details { background: #1e293b; border-radius: 8px; }
summary { display: flex; justify-content: space-between; padding: 16px; font-weight: 700; cursor: pointer; }
summary::after { content: '+'; transition: transform 0.2s ease; }
details[open] summary::after { transform: rotate(45deg); }
details p { margin: 0; padding: 0 16px 16px; color: #94a3b8; }`]],
    why: 'A × is a + turned by 45°, so one sign does both jobs and can turn smoothly. The browser opens and closes the box and tells your CSS through the `open` attribute. No JavaScript is needed.',
  },

  '26 ch-toggle-theme': {
    checks: [
      ['The page starts light', t => {
        checkColour(t, t.doc.body, '#ffffff', 'The background', 'background-color')
        checkColour(t, t.doc.body, '#1e293b', 'The text')
        t.ok(t.doc.body.classList.contains('dark') === false && /body\.dark|\.dark/.test(t.code('css')), 'There is no rule for the dark theme yet.')
      }],
      ['A click makes it dark', async t => {
        await t.click(t.$('#toggle'))
        t.settle()
        checkColour(t, t.doc.body, '#0f172a', 'The background', 'background-color')
        checkColour(t, t.doc.body, '#f1f5f9', 'The text')
      }],
      ['Another click makes it light again', async t => {
        await t.click(t.$('#toggle'))
        t.ok(t.doc.body.classList.contains('dark'), 'The first click doesn\'t put the class “dark” on the body.')
        await t.click(t.$('#toggle'))
        t.settle()
        checkColour(t, t.doc.body, '#ffffff', 'The background', 'background-color')
      }],
    ],
    hint: 'JavaScript only says which state the page is in: `classList` can add a class if it is missing and remove it if it is there, in one call. The CSS says what that state looks like.',
    answer: [
      ['js', "// Wire up the button to toggle 'dark' on document.body", "document.getElementById('toggle').addEventListener('click', () => {\n  document.body.classList.toggle('dark')\n})"],
      ['css', '/* Add dark mode styles here */', 'body.dark { background: #0f172a; color: #f1f5f9; }'],
    ],
    why: 'The script knows nothing about colours and the stylesheet nothing about clicks: they meet in one class name. `body.dark` is stronger than `body`, so it wins while the class is there. The button follows because it uses `currentColor`.',
  },

  '26 ch-tabs': {
    checks: [
      ['Clicking a tab shows its panel and hides the others', async t => {
        for (const i of [1, 2, 0]) {
          await t.click(t.all('.tab')[i])
          const shown = t.all('.panel').map(panel => t.style(panel, 'display') !== 'none')
          t.ok(shown.every((is, j) => is === (j === i)), `After a click on Tab ${'ABC'[i]} these panels show: ${shown.map((is, j) => (is ? 'ABC'[j] : '')).join('') || 'none'}.`)
        }
      }],
      ['Only the clicked tab is marked as active', async t => {
        await t.click(t.all('.tab')[2])
        t.ok(classes(t, '.tab', 'is-active').join() === 'false,false,true', `After a click on Tab C, ${classes(t, '.tab', 'is-active').filter(Boolean).length} tab(s) have the class is-active.`)
      }],
      ['The active tab has blue text and a blue line below it', t => {
        checkColour(t, t.$('.tab'), '#3b82f6', 'The text of Tab A')
        t.ok(t.colour(t.$('.tab'), 'border-bottom-color') === 'blue', `The line below it is ${t.style(t.$('.tab'), 'border-bottom-color')}.`)
        t.ok(t.style(t.all('.tab')[1], 'color') !== t.style(t.$('.tab'), 'color'), 'Tab B, which isn\'t active, is blue too.')
      }],
    ],
    hint: 'Clear first, then set: take the class off every tab and panel, and put it on two things. The tab\'s `data-panel` is the id of its panel, and JavaScript reads it as `tab.dataset.panel`.',
    answer: [
      ['js', '    // Remove is-active from all tabs and panels\n    // Add is-active to clicked tab and matching panel', "    tabs.forEach(other => other.classList.remove('is-active'));\n    panels.forEach(panel => panel.classList.remove('is-active'));\n    tab.classList.add('is-active');\n    document.getElementById(tab.dataset.panel).classList.add('is-active');"],
      ['css', '/* Add .is-active styles */', '.tab.is-active { color: #3b82f6; border-bottom-color: #3b82f6; }'],
    ],
    why: 'Clearing everything first means you never need to know which tab was open. The link between a tab and its panel is in the HTML, in `data-panel`, so a fourth tab needs no new script.',
  },

  '27 ch-mouse-follow': {
    checks: [['The dot\'s centre goes wherever the mouse goes', t => {
      for (const [x, y] of [[200, 150], [640, 480], [30, 700]]) {
        t.$('p').dispatchEvent(new t.win.MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y }))
        const box = t.box(t.$('.dot'))
        t.ok(near(box.left + box.width / 2, x) && near(box.top + box.height / 2, y), `With the mouse at ${x}, ${y} the dot is at ${Math.round(box.left + box.width / 2)}, ${Math.round(box.top + box.height / 2)}.`)
      }
    }]],
    hint: 'The event tells you where the mouse is in the window: `e.clientX` and `e.clientY`. Those are plain numbers, and `style.left` wants a length, so something has to be added at the end.',
    answer: [['js', '// Add a mousemove listener to make the dot follow the cursor', "document.addEventListener('mousemove', e => {\n  dot.style.left = e.clientX + 'px';\n  dot.style.top = e.clientY + 'px';\n});"]],
    why: '`clientX` is measured from the window\'s edge, and so is a `fixed` element, so the numbers fit. Without `\'px\'` the browser ignores the value. `translate(-50%, -50%)` pulls the dot back by half its own size, which puts its centre on the cursor.',
  },

  '27 ch-raf': {
    checks: [['The ball rolls to the right end, turns round and comes back, inside the track', async t => {
      // Frames as fast as the browser allows, so the whole trip takes a second or so.
      t.win.requestAnimationFrame = step => t.win.setTimeout(() => step(t.win.performance.now()), 0)
      const left = () => t.box(t.$('.ball')).left - t.box(t.$('.track')).left
      let [furthest, least] = [0, 0]
      const watch = () => { furthest = Math.max(furthest, left()); least = Math.min(least, left()); return true }
      const start = left()
      await t.until(() => watch() && Math.abs(left() - start) > 5, 'The ball doesn\'t move.')
      await t.until(() => watch() && furthest > 340, 'The ball never reaches the right end.', 7000)
      await t.until(() => watch() && left() < 40, 'The ball doesn\'t come back.', 7000)
      await t.until(() => watch() && left() > 60, 'After coming back it stops.', 3000)
      t.ok(furthest <= 372 && least >= -12, `It leaves the track: it went from ${px(least)} to ${px(furthest)}, and the track has room for 0 to 360.`)
    }]],
    hint: 'Each call draws one frame and asks for the next. Move `pos` by `dir * speed`. The track is 400px and the ball 40px, so at which value of `pos` must `dir` change sign?',
    answer: [['js', '  // Move pos, bounce at edges, set ball.style.left\n  // Call requestAnimationFrame(animate) to continue', "  pos += dir * speed;\n  if (pos >= 360 || pos <= 0) dir = -dir;\n  ball.style.left = pos + 'px';\n  requestAnimationFrame(animate);"]],
    why: '`requestAnimationFrame` calls your function just before the browser draws, about 60 times a second, and not at all in a hidden tab. It only does it once, so each frame has to ask for the next. The furthest place is 360 because `left` is the ball\'s left edge.',
  },

  '28 ch-slider-theme': {
    checks: [
      ['Moving the slider sets --hue on the page', async t => {
        await t.type(t.$('#hue'), '100')
        t.ok(t.style(t.doc.documentElement, '--hue').trim() === '100', `With the slider at 100, --hue is ${t.style(t.doc.documentElement, '--hue').trim()}.`)
      }],
      ['The card and the button change colour with it', async t => {
        for (const [hue, colour] of [['120', 'green'], ['0', 'red']]) {
          await t.type(t.$('#hue'), hue)
          t.ok(t.colour(t.$('.card'), 'background-color') === colour && t.colour(t.$('.btn'), 'background-color') === colour, `At ${hue} the card and button should be ${colour}.`)
        }
      }],
    ],
    hint: 'The `input` event fires all the time while the slider moves. `:root` in CSS is `document.documentElement` in JavaScript, and `style.setProperty(name, value)` can set a variable.',
    answer: [['js', '// Wire the #hue slider to update --hue on :root', "document.getElementById('hue').addEventListener('input', e => {\n  document.documentElement.style.setProperty('--hue', e.target.value);\n});"]],
    why: 'The script changes one number, and four colours follow, because the CSS works all of them out from `--hue`. `style[\'--hue\'] = …` wouldn\'t work: variables can only be set with `setProperty`.',
  },

  '28 ch-stagger': {
    checks: [
      ['Each item knows its number: 0, 1, 2, 3', t => {
        const seen = t.all('.item').map(item => t.style(item, '--i').trim() || 'nothing')
        t.ok(seen.join() === '0,1,2,3', `--i is ${seen.join(', ')}.`)
      }],
      ['So each one starts 0.1 seconds after the one before', t => {
        const seen = t.all('.item').map(item => parseFloat(t.style(item, 'animation-delay')))
        t.ok(seen.every((delay, i) => near(delay, i / 10, 0.001)), `The delays are ${seen.join('s, ')}s.`)
      }],
      ['An item you add is counted too', t => t.ok(/querySelectorAll|children|getElementsByClassName/.test(t.code('js')), 'Go through the items with a loop, not one by one.')],
    ],
    hint: '`document.querySelectorAll(\'.item\')` gives all of them, and `forEach` hands your function each one together with its number. Set the variable on the item itself.',
    answer: [['js', '// Set --i on each .item using its index', "document.querySelectorAll('.item').forEach((item, i) => {\n  item.style.setProperty('--i', i);\n});"]],
    why: 'All the items share one CSS rule, and `calc(var(--i) * 100ms)` comes out differently for each because each has its own `--i`. The script supplies the only thing CSS doesn\'t know here: the item\'s place in the list.',
  },

  '29 ch-reveal': {
    checks: [
      ['No card is revealed before you scroll', t => t.ok(!classes(t, '.card', 'is-visible').includes(true), 'A card that is still below the window already has is-visible.')],
      ['Each card is revealed as it comes in, and the next one waits', async t => {
        const cards = t.all('.card')
        for (const [i, card] of cards.entries()) {
          card.scrollIntoView({ block: 'center', behavior: 'instant' })
          await t.until(() => card.classList.contains('is-visible'), `Card ${i + 1} is in the middle of the window and isn't revealed.`)
          if (!i) t.ok(!cards[2].classList.contains('is-visible'), 'Card 3 is revealed while card 1 is only just in view.')
        }
      }],
      ['A card is dealt with once, then left alone', async t => {
        const [card] = t.all('.card')
        const show = async () => { card.scrollIntoView({ block: 'center', behavior: 'instant' }); await t.scrollTo(t.win.scrollY) }
        await show()
        await t.until(() => card.classList.contains('is-visible'), 'The first card isn\'t revealed.')
        card.classList.remove('is-visible')
        await t.scrollTo(0)
        await show()
        t.ok(!card.classList.contains('is-visible'), 'The observer is still watching a card it has already revealed. Use unobserve.')
      }],
    ],
    hint: 'The observer calls your function with a list of entries, both when a card comes in and when it leaves, so ask `entry.isIntersecting` first. `entry.target` is the card. Creating the observer isn\'t enough: it has to be told what to `observe`.',
    answer: [['js', '// Set up IntersectionObserver to add .is-visible when cards scroll into view', "const observer = new IntersectionObserver(entries => {\n  entries.forEach(entry => {\n    if (!entry.isIntersecting) return;\n    entry.target.classList.add('is-visible');\n    observer.unobserve(entry.target);\n  });\n}, { threshold: 0.3 });\n\ndocument.querySelectorAll('.card').forEach(card => observer.observe(card));"]],
    why: 'The browser already knows where everything is, and tells you when 30% of a card is in view. A scroll listener would have to ask over and over, dozens of times a second. After `unobserve` the card costs nothing more.',
  },

  '29 ch-active-nav': {
    checks: [
      ['The link of the section you are reading is marked, and no other', async t => {
        for (const name of ['one', 'two', 'three', 'one']) {
          t.$(`section[data-section=${name}]`).scrollIntoView({ block: 'start', behavior: 'instant' })
          await t.scrollTo(t.win.scrollY)
          const marked = t.all('.nav a').filter(link => link.classList.contains('is-active')).map(link => link.dataset.target)
          t.ok(marked.join() === name, `In section ${name}, the marked links are: ${marked.join(', ') || 'none'}.`)
        }
      }],
    ],
    hint: '`rootMargin` shrinks the window to a thin band near its middle, so about one section at a time is in it. For the one that comes in, go through all the links: each gets the class if its `data-target` matches, and loses it if not.',
    answer: [['js', '// Set up IntersectionObserver on sections to drive active nav link', "const observer = new IntersectionObserver(entries => {\n  entries.forEach(entry => {\n    if (!entry.isIntersecting) return;\n    navLinks.forEach(link => {\n      link.classList.toggle('is-active', link.dataset.target === entry.target.dataset.section);\n    });\n  });\n}, { rootMargin: '-40% 0px -50% 0px' });\n\ndocument.querySelectorAll('section[data-section]').forEach(section => observer.observe(section));"]],
    why: 'Without the margin, two sections are often on the screen together and both would count. With 40% cut off the top and 50% off the bottom, only the one under a thin band just above the middle does. `toggle(name, condition)` adds or removes, so one loop marks the right link and clears the rest.',
  },
}

/** Which of an accordion question's pseudo-elements is its +, or null. */
const iconOf = (t, summary) => ['::after', '::before'].find(pseudo => /[+＋]/.test(t.style(summary, 'content', pseudo))) ?? null
