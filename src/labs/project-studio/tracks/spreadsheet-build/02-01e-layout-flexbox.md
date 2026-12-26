---
title: Styling 5 — Layout in a Line: Flexbox
runtime: none
teaches: flexbox, gap, flex-wrap
uses: css, box model
---

### The story so far

The portfolio page has semantic HTML (Styling 1), a stylesheet whose rules you can predict (Styling 2), space from a scale and a centred column (Styling 3), and a type scale, a palette of colour tokens, and buttons with hover and focus states (Styling 4). Your Your turn added a dark theme. Every part of the page still sits in one column, one block under the next.

### What this lesson builds

The first layout. Four things on the page go side by side instead of stacking:

```text
before                                  after
──────                                  ─────
Sam Rivera                              Sam Rivera              Projects  About  Contact
• Projects
• About                                 [See my projects] [About me]
• Contact
[See my projects] [About me]            (and the contact links in a row: your turn)
```

All of it is **flexbox**: one property, `display: flex`, on the parent, and a few more that say how to share the space.

So far everything on the portfolio sits in one column, each block under the last: that's the browser's **normal flow**. Layout is the art of breaking out of it on purpose: a name on the left and the menu on the right, buttons side by side, cards in rows. CSS has two layout systems built for this. **Flexbox**, this lesson, arranges things in **one line**, a row or a column. **Grid**, the next lesson, arranges them in rows and columns at once.

## The header in a row

The header should have your name on the left and the nav on the right, on one line. Make the header a **flex container**, and make your name look like a logo rather than a link:

```css file=playground/site/style.css
*,
*::before,
*::after {
  box-sizing: border-box;
}

:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 1rem;
  --space-4: 1.5rem;
  --space-5: 3rem;

  --color-text: #1f2933;
  --color-muted: #52606d;
  --color-bg: #ffffff;
  --color-surface: #f5f7fa;
  --color-border: #e4e7eb;
  --color-accent: #2563eb;
  --color-accent-strong: #1d4ed8;
  --color-on-accent: #ffffff;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--color-text);
  background: var(--color-bg);
}

h1,
h2,
h3 {
  margin: 0 0 var(--space-3);
  line-height: 1.2;
}

h1 {
  font-size: 2.5rem;
}

h2 {
  font-size: 1.75rem;
}

h3 {
  font-size: 1.25rem;
}

p {
  margin: 0 0 var(--space-3);
  max-width: 65ch;
}

a {
  color: var(--color-accent);
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.name {
  color: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
  background: var(--color-surface);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}

footer {
  padding: var(--space-4) var(--space-3);
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  text-align: center;
}

.button {
  display: inline-block;
  padding: var(--space-2) var(--space-4);
  border: 2px solid var(--color-accent);
  border-radius: 0.5rem;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  background: var(--color-accent-strong);
  border-color: var(--color-accent-strong);
}

.button.secondary {
  background: transparent;
  color: var(--color-accent);
}

.button.secondary:hover {
  background: var(--color-surface);
}

:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-text: #e4e7eb;
    --color-muted: #9aa5b1;
    --color-bg: #111827;
    --color-surface: #1f2937;
    --color-border: #374151;
    --color-accent: #60a5fa;
    --color-accent-strong: #93c5fd;
    --color-on-accent: #111827;
  }
}
```

- **`display: flex`** on an element makes it a **flex container**, and its children (here the name and the nav) **flex items**. The items line up along the container's **main axis**, which is a row by default.
- **`justify-content`** spreads the items along the main axis. `space-between` pushes the first to the start and the last to the end, with the spare space between them: name left, nav right. Other values: `flex-start` (all at the start, the default), `center`, `flex-end`, `space-around`.
  Here's the arithmetic, with round numbers. Say the header's content is 960px wide, your name 150px and the nav 250px. The items use 400px, so 560px is **spare**. Each value of `justify-content` is a rule for where the spare space goes:

  | value | before the name | between them | after the nav |
  |---|---|---|---|
  | `flex-start` | 0 | 0 | 560 |
  | `center` | 280 | 0 | 280 |
  | `space-between` | 0 | 560 | 0 |
  | `space-around` | 140 | 280 | 140 |

  Make the window narrower and the spare space shrinks, but `space-between` still puts all of it in the middle, so the name stays left and the nav right at any width.
- **`align-items`** places the items along the **cross axis**, at right angles to the main one: here, up and down. `center` lines up the name's middle with the nav's middle, though they're different heights. (The default, `stretch`, makes them all as tall as the tallest.)
- **`.name`**: inherited colour, bigger and bolder, no underline.

Check the table with your own hands. Here's the header, with the same numbers to start with. Change the room, and then the rule:

```figure
name: web/Flex
caption: The name wants 150 and the nav 250. Where does the space go? Then give one of them a flex-grow of 1.
props: {"width": 560, "gap": 0, "rule": "space-between", "items": [{"name": "Name", "basis": 150}, {"name": "Nav", "basis": 250}]}
```

```predict
question: The header is 700px wide inside, the name 150 and the nav 250. With space-around, how many pixels are there before the name?
answer: 75
explain: 700 − 400 = 300 are left over. Each of the two items gets an equal share, 150, and half of that goes on either side of it: 75. Between the two, both halves meet and make 150.
verify: page playground/site/index.html "(() => { document.body.innerHTML = '<div style=\"display:flex;justify-content:space-around;width:700px\"><i style=\"width:150px\"></i><i style=\"width:250px\"></i></div>'; document.body.style.margin = 0; return document.querySelector('i').getBoundingClientRect().left; })()"
```

In DevTools' Elements tab, a small **flex** badge now sits next to `<header>`. Click it: the page outlines the container and its items, and hatches the space between them.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('header')).display" flex label="the header is a flex container"
page playground/site/index.html "(() => { const h = document.querySelector('header').getBoundingClientRect(); const n = document.querySelector('header nav').getBoundingClientRect(); return h.right - n.right < 20 && n.left > h.left + 100; })()" true label="the nav is at the right of the header"
```

## The nav's links in a row

The nav's three links are still stacked, with bullets. Its list can be a flex container too:

```css file=playground/site/style.css
*,
*::before,
*::after {
  box-sizing: border-box;
}

:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 1rem;
  --space-4: 1.5rem;
  --space-5: 3rem;

  --color-text: #1f2933;
  --color-muted: #52606d;
  --color-bg: #ffffff;
  --color-surface: #f5f7fa;
  --color-border: #e4e7eb;
  --color-accent: #2563eb;
  --color-accent-strong: #1d4ed8;
  --color-on-accent: #ffffff;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--color-text);
  background: var(--color-bg);
}

h1,
h2,
h3 {
  margin: 0 0 var(--space-3);
  line-height: 1.2;
}

h1 {
  font-size: 2.5rem;
}

h2 {
  font-size: 1.75rem;
}

h3 {
  font-size: 1.25rem;
}

p {
  margin: 0 0 var(--space-3);
  max-width: 65ch;
}

a {
  color: var(--color-accent);
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.name {
  color: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
}

nav ul {
  display: flex;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
  background: var(--color-surface);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}

footer {
  padding: var(--space-4) var(--space-3);
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  text-align: center;
}

.button {
  display: inline-block;
  padding: var(--space-2) var(--space-4);
  border: 2px solid var(--color-accent);
  border-radius: 0.5rem;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  background: var(--color-accent-strong);
  border-color: var(--color-accent-strong);
}

.button.secondary {
  background: transparent;
  color: var(--color-accent);
}

.button.secondary:hover {
  background: var(--color-surface);
}

:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-text: #e4e7eb;
    --color-muted: #9aa5b1;
    --color-bg: #111827;
    --color-surface: #1f2937;
    --color-border: #374151;
    --color-accent: #60a5fa;
    --color-accent-strong: #93c5fd;
    --color-on-accent: #111827;
  }
}
```

Before you refresh, predict:

```predict
question: The `nav ul` is now `display: flex`, with nothing else about direction. Where do its three links go?
choice: Side by side in a row
choice: Still one under another
choice: Into a grid of three columns
answer: Side by side in a row
explain: A flex container's main axis is a row unless you say otherwise (`flex-direction: column`). Each `li` is a flex item, placed one after the other along that row, with `gap` between them.
verify: page playground/site/index.html "(() => { const tops = [...document.querySelectorAll('nav li')].map((li) => Math.round(li.getBoundingClientRect().top)); return tops.every((t) => t === tops[0]) ? 'Side by side in a row' : 'Still one under another'; })()"
```

- **`gap`** puts space *between* items only, never before the first or after the last, which is exactly what you want and what margins can't easily do.
- **`list-style: none`, `margin: 0`, `padding: 0`** remove the bullets and the indent the browser gives every list. It's still a list for screen readers, which is why it stays a `<ul>`.

```check
page playground/site/index.html "(() => { const tops = [...document.querySelectorAll('nav li')].map((li) => Math.round(li.getBoundingClientRect().top)); return tops.every((t) => t === tops[0]); })()" true label="the nav links sit in one row"
page playground/site/index.html "getComputedStyle(document.querySelector('nav ul')).listStyleType" none label="the nav list has no bullets"
```

## An experiment: the flex lab

The best way to learn flexbox is to change one property at a time and watch. The lab page is supplied, so your time goes on the experiments: click **Create provided playground/css/flex-lab.html** and read it.

```html file=playground/css/flex-lab.html provided
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Flex lab</title>
    <style>
      .row {
        display: flex;
        gap: 8px;
        width: 600px;
        padding: 8px;
        border: 2px dashed #9aa5b1;
      }

      .box {
        padding: 16px;
        border: 1px solid #2563eb;
        background: #dbeafe;
      }

      .grow {
        flex: 1;
      }
    </style>
  </head>
  <body>
    <div class="row">
      <div class="box">One</div>
      <div class="box grow">Two</div>
      <div class="box">Three</div>
    </div>
  </body>
</html>
```

```predict
question: Box Two has `flex: 1`; One and Three don't. How wide is Two?
choice: The same width as One and Three
choice: Wider: it takes all the space left over in the row
choice: Exactly a third of the row
answer: Wider: it takes all the space left over in the row
explain: Flex items start at the width of their content. `flex: 1` says "grow to fill whatever space is left over". Only Two can grow, so it takes all of it. Give One `flex: 1` too and they share the leftover equally; `flex: 2` on one item gives it twice the share.
verify: page playground/css/flex-lab.html "(() => { const [a, b] = document.querySelectorAll('.box'); return b.offsetWidth > a.offsetWidth * 2 ? 'Wider: it takes all the space left over in the row' : 'The same width as One and Three'; })()"
```

Open it (`start playground/css/flex-lab.html`) and experiment, refreshing after each change. Predict before every refresh:

1. Add `justify-content: center` to `.row`. Then remove `flex: 1` from `.grow`. What does `justify-content` do when there's no leftover space?
2. Add `align-items: flex-start` to `.row`, and put a long sentence in box Three. Then try `center` and `stretch`.
3. Add `flex-direction: column` to `.row`. Which axis does `justify-content` work along now?
4. Make the row `width: 200px` and add `flex-wrap: wrap`. What happens to Three?

Nothing is checked here but that the lab exists: it's your playground. The DevTools flex badge on `.row` gives you buttons for each property, which is a fast way to try values.

```check
page playground/css/flex-lab.html "document.querySelectorAll('.row > .box').length" 3 label="the lab page has a row of three boxes"
```

## Who gets the space, and who gives it {#who-gets-the-space}

"Two takes what's left over" is one case of a general rule. The browser works in three moves:

1. Every item says how wide it **wants** to be (its content, or a width you gave it).
2. Subtract all of that, and the gaps, from the room in the row.
3. Is something **left over**? Share it by `flex-grow`. Is something **missing**? Take it away by `flex-shrink`.

```trace python The three moves
def row(room, gap, items):
    wanted = sum(want for want, grow in items)
    free = room - wanted - gap * (len(items) - 1)
    parts = sum(grow for want, grow in items)
    sizes = []
    for want, grow in items:
        if free > 0 and parts > 0:
            sizes.append(want + free * grow / parts)
        elif free < 0:
            sizes.append(want + free * want / wanted)
        else:
            sizes.append(want)
    return free, sizes

print(row(600, 0, [(100, 1), (100, 2), (100, 0)]))
print(row(600, 0, [(300, 1), (100, 1)]))
print(row(200, 0, [(300, 0), (100, 0)]))
> In the second row both grow by 1. Why aren't they the same width in the end?
> In the third, each gives 25% of... what?
```

The second line of output is the one that surprises people. `flex-grow: 1` on both doesn't mean *equal widths*. It means equal shares **of what's left over**, on top of what each wanted. For equal widths, nobody may want anything to begin with. That's just what the short form `flex: 1` says: grow 1, shrink 1, and a starting width of **0**. Then everything is left over, and equal shares are equal widths.

The third line shows shrinking. 200 are missing. If both gave 100, the small one would be gone. So each gives in proportion to its size: 300 gives 150, and 100 gives 50.

Try all of it, and make the row too narrow:

```figure
name: web/Flex
caption: The lab page's three boxes. Set the room to 160 and see who gives how much.
props: {"width": 480, "gap": 8, "shrink": true, "items": [{"name": "One", "basis": 60, "grow": 1, "min": 34}, {"name": "Two", "basis": 160, "grow": 1, "min": 34}, {"name": "Three", "basis": 80, "min": 48}]}
```

```predict
question: A row has 500px of room and no gaps. A wants 100 with flex-grow 3, B wants 200 with flex-grow 1. How wide is A?
answer: 250
explain: 500 − 300 = 200 are left over, in 3 + 1 = 4 parts of 50. A gets 3 of them: 100 + 150 = 250. B gets 200 + 50 = 250. That they're equal here is a coincidence of the numbers.
verify: page playground/site/index.html "(() => { document.body.innerHTML = '<div style=\"display:flex;width:500px\"><i style=\"flex:3 1 100px\"></i><i style=\"flex:1 1 200px\"></i></div>'; return document.querySelector('i').getBoundingClientRect().width; })()"
```

## Break it: the word that won't shrink {#break-it}

**Break it.** In the flex lab, give the row `width: 200px`, and put a very long word into box Two: `Donaudampfschifffahrtsgesellschaft`. Refresh. The row is 200px, and the boxes stick out of it.

```predict
question: Every item may shrink (flex-shrink is 1 by default). Why does box Two stay so wide?
choice: flex: 1 forbids shrinking
choice: No item goes below the width of its longest word
choice: The browser is out of date
answer: No item goes below the width of its longest word
explain: A flex item has a hidden minimum, min-width: auto, which means "as wide as the longest thing in me that can't be broken". It protects text from being cut off. But a long web address or a wide table can push the whole page sideways with it.
```

Add `min-width: 0` to `.box` and refresh: now it may shrink, and the word sticks out of the box instead of the box out of the row. `overflow-wrap: anywhere` would break the word as well.

Remember this one. "My flexbox overflows and I don't know why" is nearly always that hidden minimum, and you'll need `min-width: 0` again when the spreadsheet gets a side panel. Undo your changes to the lab page, or keep them; it's your lab.

## Buttons that wrap

The two buttons sit in a paragraph, separated only by the space between words. Make that paragraph a flex container with a gap, and let it **wrap**:

```css file=playground/site/style.css
*,
*::before,
*::after {
  box-sizing: border-box;
}

:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 1rem;
  --space-4: 1.5rem;
  --space-5: 3rem;

  --color-text: #1f2933;
  --color-muted: #52606d;
  --color-bg: #ffffff;
  --color-surface: #f5f7fa;
  --color-border: #e4e7eb;
  --color-accent: #2563eb;
  --color-accent-strong: #1d4ed8;
  --color-on-accent: #ffffff;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--color-text);
  background: var(--color-bg);
}

h1,
h2,
h3 {
  margin: 0 0 var(--space-3);
  line-height: 1.2;
}

h1 {
  font-size: 2.5rem;
}

h2 {
  font-size: 1.75rem;
}

h3 {
  font-size: 1.25rem;
}

p {
  margin: 0 0 var(--space-3);
  max-width: 65ch;
}

a {
  color: var(--color-accent);
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.name {
  color: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
}

nav ul {
  display: flex;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
  background: var(--color-surface);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}

footer {
  padding: var(--space-4) var(--space-3);
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  text-align: center;
}

.button {
  display: inline-block;
  padding: var(--space-2) var(--space-4);
  border: 2px solid var(--color-accent);
  border-radius: 0.5rem;
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  background: var(--color-accent-strong);
  border-color: var(--color-accent-strong);
}

.button.secondary {
  background: transparent;
  color: var(--color-accent);
}

.button.secondary:hover {
  background: var(--color-surface);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-text: #e4e7eb;
    --color-muted: #9aa5b1;
    --color-bg: #111827;
    --color-surface: #1f2937;
    --color-border: #374151;
    --color-accent: #60a5fa;
    --color-accent-strong: #93c5fd;
    --color-on-accent: #111827;
  }
}
```

- **`flex-wrap: wrap`** lets items move onto a new line when they don't fit, instead of squeezing. On a narrow phone screen the second button drops under the first; the `gap` keeps space between the lines too.
- Without `wrap`, flex items shrink to fit their container, and text inside them squashes onto extra lines. For buttons, wrapping is almost always better.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('.actions')).display" flex label="the buttons' paragraph is a flex container"
page playground/site/index.html "getComputedStyle(document.querySelector('.actions')).flexWrap" wrap label="the buttons wrap when they don't fit"
page playground/site/index.html "getComputedStyle(document.querySelector('.actions')).columnGap" 16px label="with a gap of --space-3 between them"
```

## Commit

```powershell
git add playground
git commit -m "Lay out the header and buttons with flexbox; a flex lab"
```

```check
git-tracked playground/css/flex-lab.html
git-clean
```

## Your turn: contact links in a row

The contact section's links are still a bulleted list. Lay them out in a row, as the nav's are: no bullets and no indent, `--space-4` between them, and wrapping onto a new line when the screen is too narrow. Keep it a `<ul>` in the HTML.

Commit when it's done.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('#contact ul')).display" flex label="the contact list is a flex container" -- Write a rule for the list inside the contact section.
page playground/site/index.html "(() => { const tops = [...document.querySelectorAll('#contact li')].map((li) => Math.round(li.getBoundingClientRect().top)); return tops.every((t) => t === tops[0]); })()" true label="its links sit in one row"
page playground/site/index.html "getComputedStyle(document.querySelector('#contact ul')).listStyleType + ' ' + getComputedStyle(document.querySelector('#contact ul')).paddingLeft" "none 0px" label="no bullets and no indent"
page playground/site/index.html "getComputedStyle(document.querySelector('#contact ul')).columnGap + ' ' + getComputedStyle(document.querySelector('#contact ul')).flexWrap" "24px wrap" label="a gap of --space-4, and wrapping"
page playground/site/index.html "document.querySelector('#contact ul').tagName" UL label="it's still a list in the HTML"
git-clean -- Commit it: git commit -am "Put the contact links in a row"
```

```hints
nudge: The nav's list already looks like this. What's different is only which list the rule selects, and the wrapping.
concept: `#contact ul` selects the list inside the element whose id is `contact`. (Ids are fine for *finding* an element; a class would be better if other pages had contact lists too.) Every property you need is in the `nav ul` rule and the `.actions` rule.
shape: One new rule: `display`, `flex-wrap`, `gap`, then the three lines that remove the list's look.
answer: ~~~css
#contact ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
~~~
```
