---
title: Styling 4 — Type and Colour
runtime: none
teaches: type scale, line length, colour palette, contrast, design tokens, pseudo-classes, focus, prefers-color-scheme
uses: custom properties, specificity, rem
---

### The story so far

The portfolio page has semantic HTML (Styling 1) and a stylesheet (Styling 2) that decides which rule wins by specificity, then order. Styling 3 added space: `box-sizing: border-box` on everything, a spacing scale of five **custom properties** on `:root` (`--space-1` to `--space-5`), cards with padding and rounded corners, and `main` held to a centred column. Your Your turn gave the sections and the header room to breathe.

### What this lesson builds

The text and colour of the page, as decisions written down once:

| decision | how it's written |
|---|---|
| a **type scale**: h1 40px, h2 28px, h3 20px, body 16px | `rem` sizes, so they grow with the reader's own text-size setting |
| comfortable reading | `line-height: 1.6`, and paragraphs at most 65 characters wide |
| a **palette** of eight colours | tokens on `:root`, `--color-text` to `--color-on-accent`; nothing else names a colour |
| text everyone can read | every pair of text and background at 4.5 : 1 contrast or more |
| buttons that respond | `.button`, a hover state, a quieter `.secondary` variant, and a visible keyboard focus |

Your Your turn adds a dark theme, by setting the same eight tokens again.

Most of a web page is text, so most of how a page looks is how its text looks: sizes that make the structure obvious at a glance, lines short enough to read, and colours that are calm, consistent and readable by everyone. This lesson gives the portfolio a type scale and a colour palette, and buttons that respond to the mouse and the keyboard.

## Text that's comfortable to read

Start with the body text, and what all headings share. Change `playground/site/style.css` to this (the new lines are in `body`, and the new `h1, h2, h3` rule under it):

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
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: #1f2933;
}

h1,
h2,
h3 {
  margin: 0 0 var(--space-3);
  line-height: 1.2;
}

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid #e4e7eb;
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
}

header {
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}
```

(Your rules from the last Your turn may sit somewhere else in your file, or be written a little differently. Keep yours if they pass.)

- **`font-size: 1rem`** on the body: the reader's own default size, whatever they've chosen. The next step explains why that matters.
- **`line-height: 1.6`** puts space between lines of body text: long text set tight is tiring to read. A `line-height` without a unit means "times this element's font size".
- **`h1, h2, h3`**: headings are short and big, so they get a tighter `1.2`.
- **Margins only below.** Browsers give headings margins above *and* below, in sizes that vary by element. `margin: 0 0 var(--space-3)` (top, sides, bottom) makes the flow of text regular, and keeps space on the scale.

```check
page playground/site/index.html "getComputedStyle(document.body).lineHeight" 25.6px label="body text has a line height of 1.6"
page playground/site/index.html "getComputedStyle(document.querySelector('h2')).marginTop + ' ' + getComputedStyle(document.querySelector('h2')).marginBottom" "0px 16px" label="headings have space below only, from the scale"
```

## A type scale

Headings should look like what they are: the `h1` biggest, each level smaller. A **type scale** is a short set of sizes, each a fixed step bigger than the last, chosen once like the spacing scale:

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
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: #1f2933;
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

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid #e4e7eb;
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
}

header {
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}
```

The scale goes 1, 1.25, 1.75, 2.5: each step about 1.4 times the last. A clear, regular jump is what makes a heading look like a heading.

The sizes are in **`rem`**, not `px`. People who find small text hard to read set a bigger default font size in their browser; sizes in `rem` grow with that setting, and sizes in `px` ignore it. An experiment shows what that buys:

```predict
question: `h1` is `2.5rem`. A reader has set their browser's default text size to 20px instead of 16px. How big is the `h1`, in pixels?
answer: 50
explain: `rem` is relative to the root element's font size, which follows the reader's setting: 2.5 × 20 = 50. Written as `40px`, it would stay 40 whatever the reader needed.
verify: page playground/site/index.html "(() => { document.documentElement.style.fontSize = '20px'; return parseFloat(getComputedStyle(document.querySelector('h1')).fontSize); })()"
```

Why "each step about 1.4 times the last"? It's the argument from the spacing scale: the eye compares sizes by ratio. But here two things pull against each other. A big ratio makes levels easy to tell apart, and the sizes run away with it:

```trace python How fast does a scale grow?
def scale(ratio, levels):
    size = 16
    sizes = [size]
    for _ in range(levels):
        size = size * ratio
        sizes.append(round(size))
    return sizes

for ratio in [1.1, 1.25, 1.4, 1.6]:
    print(ratio, scale(ratio, 3))
> With 1.1, how many pixels lie between the text and the smallest heading?
> With 1.6 and one more level, how big would the top heading be?
```

1.1 gives headings you can hardly tell from the text. 1.6 gives a top heading that fills a phone. Most designs settle between 1.2 and 1.5, and the more levels a page has, the smaller the ratio must be. This lesson starts with a smaller step, 16 to 20, because an `h3` sits close to its text. Then it goes on by about 1.4: 20, 28, 40.

Try it: in your browser's settings, find the default font size, make it bigger, and watch the page grow with it. Then put it back.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('h1')).fontSize" 40px label="the h1 is 2.5rem (40px)"
page playground/site/index.html "getComputedStyle(document.querySelector('h2')).fontSize" 28px label="h2s are 1.75rem (28px)"
page playground/site/index.html "(() => { document.documentElement.style.fontSize = '20px'; return getComputedStyle(document.querySelector('h1')).fontSize; })()" 50px label="the h1 grows with the reader's text size (rem, not px)" -- Write the sizes in rem.
```

## Line length

On a wide screen, a paragraph runs the whole width of the 60rem column: over 130 characters a line. Long lines are hard to read, because the eye loses its place going back to the start of the next one. Give paragraphs a maximum width, and the same margins as headings:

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
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  color: #1f2933;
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
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid #e4e7eb;
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
}

header {
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}
```

**`max-width: 65ch`** keeps lines to about 65 characters. `ch` is the width of the character `0` in the current font. Between 45 and 75 characters is the range typographers have recommended for centuries.

There's a limit on both sides, and each has its reason. When you reach the end of a line, your eye jumps back to the start of the next one. The longer the line, the smaller the angle of that jump, and the easier it is to land on the wrong line. With very short lines you land safely, but you jump all the time, and sentences are cut into pieces. A larger `line-height` gives the eye a wider target. That's why long lines need more of it, and why a heading of three words can do with 1.2.

```predict
question: Body text is 16px with line-height 1.6. A paragraph has 5 lines. How many pixels tall is it?
answer: 128
explain: Each line takes 16 × 1.6 = 25.6px, and 5 × 25.6 = 128. The letters themselves are no larger than before: the extra 9.6px per line is empty space, half above the letters and half below.
verify: page playground/site/index.html "(() => { document.body.innerHTML = '<p style=\"margin:0;font-size:16px;line-height:1.6;max-width:none\">a<br>b<br>c<br>d<br>e</p>'; return Math.round(document.querySelector('p').getBoundingClientRect().height); })()"
```

```check
page playground/site/index.html "getComputedStyle(document.querySelector('#about p')).maxWidth !== 'none'" true label="paragraphs have a maximum width"
page playground/site/index.html "getComputedStyle(document.querySelector('#about p')).marginTop" 0px label="paragraphs have no space above, only below"
```

## A palette, as tokens

A good palette is small: a few **neutrals** (the page's background, a slightly different surface for cards, a border, the text, and a quieter text for less important things) and **one accent** colour for links and buttons. Every colour on the page comes from that list. Name them on `:root`, like the spacing, and use them for the body and links:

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

main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 var(--space-3);
}

.card {
  padding: var(--space-4);
  border: 1px solid #e4e7eb;
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
}

header {
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}
```

- **`--color-text`** and **`--color-bg`** are the page's main pair, now set on `body`.
- **The accent** has a stronger version for hover, and a colour for text placed *on* it (the next steps use both).
- **`a`** reads `--color-accent` instead of naming a colour. Nothing should name a colour any more except `:root`, so changing the whole palette, or adding a dark one in this lesson's Your turn, means changing `:root` only.

```check
page playground/site/index.html "getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim()" "#2563eb" label="the accent is a token on :root"
page playground/site/index.html "getComputedStyle(document.querySelector('#contact a')).color" "rgb(37, 99, 235)" label="links use the accent"
page playground/site/index.html "getComputedStyle(document.body).backgroundColor" "rgb(255, 255, 255)" label="the body's background comes from --color-bg"
```

## Readable for everyone

Light grey text on white looks elegant in a design tool and is unreadable for many people: older eyes, a bright room, a cheap screen. The Web Content Accessibility Guidelines (**WCAG**) put a number on it: the **contrast ratio** between text and its background, from 1 : 1 (the same colour) to 21 : 1 (black on white). Body text needs at least **4.5 : 1**; large headings at least 3 : 1.

```predict
question: The light grey `#9aa5b1` on white looks fine on many screens. Is it enough for body text, at 4.5 : 1 or more?
choice: Yes, easily
choice: No, about 2.5 : 1
answer: No, about 2.5 : 1
explain: It's 2.50 : 1, well under the 4.5 : 1 that body text needs. This palette's muted grey, `#52606d`, is 6.46 : 1, and the main text colour is 14.76 : 1. The accent blue on white is 5.17 : 1, so links pass too.
verify: node -e "const l = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); const r = (l('ffffff') + 0.05) / (l('9aa5b1') + 0.05); console.log(r >= 4.5 ? 'Yes, easily' : 'No, about 2.5 : 1')"
```

**Where the ratio comes from.** Each colour gets a **relative luminance**: how bright it looks, from 0 (black) to 1 (white). The red, green and blue parts are each turned into a brightness, then added in the proportions eyes are sensitive to: green counts most (0.7152), red less (0.2126), blue least (0.0722). For the accent `#2563eb`:

| part | hex | out of 255 | brightness | × weight |
|---|---|---|---|---|
| red | `25` | 37 | 0.0185 | 0.0039 |
| green | `63` | 99 | 0.1248 | 0.0892 |
| blue | `eb` | 235 | 0.8308 | 0.0600 |
| | | | **luminance** | **0.1532** |

White's luminance is 1. The ratio is (brighter + 0.05) ÷ (darker + 0.05) = 1.05 ÷ 0.2032 = **5.17**. (The brightness column isn't simply the value ÷ 255: screens store colour on a curve, and the formula undoes it. The checks in this section do the whole calculation in code.)

Three questions about that formula, since each number in it has a reason.

**Why is green worth ten times as much as blue?** Your eye has three kinds of receptors for colour, and the ones that decide how *bright* something looks react mostly to green light. Pure blue on black is nearly invisible, and pure green on black glows. Screens show the same thing: at full power, blue adds hardly any brightness.

**Why a curve, and not value ÷ 255?** Eyes notice small differences in the dark, and overlook them in the light. If the 256 steps were spread evenly by amount of light, the dark ones would be far apart to the eye and the light ones wasted. So the steps are packed closely in the dark. The value 128, half of 255, stands for only about 22% of the light. The exponent 2.4 undoes that packing.

**Why + 0.05?** A black screen isn't perfectly dark: the room's light is reflected in it. The 0.05 stands for that reflection. Without it, white on black would be 1 ÷ 0, and with it the ratio is 1.05 ÷ 0.05 = 21. That's where the odd maximum comes from.

Move the colours yourself, and try to find the lightest grey that still passes on white:

```figure
name: web/Contrast
caption: Start with the grey from the question. Which of the three channels moves the ratio most?
props: {"text": "#9aa5b1", "background": "#ffffff"}
```

You don't calculate this by hand in practice: in DevTools, click any colour swatch in the Styles pane, and the colour picker shows the contrast ratio against the background, with a tick or a cross. Try it now on the link colour: `5.17`, and a tick.

## Break it: right on white, wrong elsewhere {#break-it}

**Break it.** A colour doesn't pass or fail. A **pair** does. The accent `#2563eb` is 5.17 on white. Put it on something darker and watch the number fall:

```trace python One text colour, five backgrounds
def light(part):
    c = part / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

def luminance(rgb):
    red, green, blue = rgb
    return 0.2126 * light(red) + 0.7152 * light(green) + 0.0722 * light(blue)

accent = luminance((0x25, 0x63, 0xEB))
for grey in [255, 245, 235, 225, 215]:
    paper = luminance((grey, grey, grey))
    ratio = (paper + 0.05) / (accent + 0.05)
    print(grey, round(ratio, 2), "ok" if ratio >= 4.5 else "too weak")
> Which background is the first that fails? Could you have seen that with your own eyes?
```

So every new background asks the question again for every text that stands on it: cards, badges, hover colours, the dark theme. This is why the palette keeps so few of them.

```predict
question: The ratio of text to background is 5.17. Somebody swaps the two colours: white text on a blue button. What's the ratio now?
choice: Lower: light text on dark is harder to read
choice: The same
choice: Higher
answer: The same
explain: The formula puts the brighter colour on top, whichever one that is, so the order doesn't matter. One calculation covers blue links on white and white text on blue buttons.
```

## Surfaces and a footer

Two more uses of the palette: cards on a surface colour, and a footer that recedes:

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
```

- **`.card`** gets `--color-surface`, a shade off the background: just enough to separate the cards without a heavy border. Its border now reads `--color-border`.
- **`footer`** has its own rule: a thin top border, padding from the scale, muted text (6.46 : 1, so still readable), centred with `text-align: center`.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('.card')).backgroundColor" "rgb(245, 247, 250)" label="cards use the surface colour"
page playground/site/index.html "getComputedStyle(document.querySelector('footer')).color" "rgb(82, 96, 109)" label="the footer's text is muted"
page playground/site/index.html "getComputedStyle(document.querySelector('footer')).textAlign" center label="the footer is centred"
```

## Links that look like buttons

The two links at the top, *See my projects* and *About me*, are the actions you most want a visitor to take. They have the class `button`, so give them a button's shape:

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
```

- **`display: inline-block`.** A link is an *inline* element: it flows inside a line of text, and padding above and below it doesn't push other things away. `inline-block` keeps it in the line but makes it a proper box, so its padding works.
- **The colours** are the accent and the text-on-accent token: white on `#2563eb` is 5.17 : 1.
- **`text-decoration: none`** removes the underline; the shape says "clickable" instead.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('.button')).backgroundColor" "rgb(37, 99, 235)" label="the main button is filled with the accent"
page playground/site/index.html "getComputedStyle(document.querySelector('.button')).color" "rgb(255, 255, 255)" label="its text is white"
page playground/site/index.html "getComputedStyle(document.querySelector('.button')).display" inline-block label="buttons are inline blocks"
```

## States and variants

A button should respond when the mouse is over it, and the second action should look less important than the first:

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
```

- **`:hover`** is a **pseudo-class**: it matches an element only while something is true, here while the mouse is over it. A small change on hover tells people "this is clickable".
- **`.button.secondary`**, two classes with **no space**, means one element with both classes. (With a space, it would mean a `.secondary` *inside* a `.button`.) Its specificity is (0, 2, 0), so it beats `.button`.

How does the browser turn `.button.secondary` into (0, 2, 0)? It counts, as in Styling 2, and the space between two classes changes the meaning but not the count. Before you answer, compare `.button.secondary` with `.button .secondary` once more.

```predict
question: The second button has both classes, `button` and `secondary`. Both rules set `background`. Which background does it get?
choice: The accent blue, from .button
choice: Transparent, from .button.secondary
answer: Transparent, from .button.secondary
explain: `.button.secondary` is (0, 2, 0) and `.button` is (0, 1, 0): the more specific rule wins, wherever it's written. So the secondary button is blue text and a blue border on no background: an outline.
verify: page playground/site/index.html "getComputedStyle(document.querySelector('.button.secondary')).backgroundColor === 'rgba(0, 0, 0, 0)' ? 'Transparent, from .button.secondary' : 'The accent blue, from .button'"
```

Hover over both buttons to see the states.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('.button.secondary')).backgroundColor" "rgba(0, 0, 0, 0)" label="the secondary button has no fill"
page playground/site/index.html "getComputedStyle(document.querySelector('.button.secondary')).color" "rgb(37, 99, 235)" label="its text is the accent"
```

## Keyboard focus

Press **Tab** on the page a few times. Something is highlighted as you go, by the browser's default: often faint, and different in every browser. People who can't use a mouse move through a page with Tab; without a clear focus, they're lost. Give focus a style of your own:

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
```

**`:focus-visible`** matches the element that has the keyboard's focus, when the browser judges a visible marker is needed: when you move with **Tab**, not when you click. `outline` draws a line outside the border that takes up no space, so nothing moves; `outline-offset` leaves a small gap. Never remove the focus outline without replacing it.

```check
page playground/site/index.html "(() => { const b = document.querySelector('.button'); b.focus(); return getComputedStyle(b).outlineStyle + ' ' + getComputedStyle(b).outlineWidth; })()" "solid 3px" label="a focused button shows your 3px outline"
```

## Commit

```powershell
git commit -am "Give the portfolio a type scale, a palette and buttons"
```

```check
git-clean
```

## Your turn: a dark theme

Many people set their computer to **dark mode**. A page can follow that setting with a **media query**, a block of rules that applies only when a condition is true:

```css
@media (prefers-color-scheme: dark) {
  /* rules here apply only in dark mode */
}
```

(Styling 7 uses media queries for screen sizes.) Because every colour on the page is a token, a dark theme only has to set the tokens again.

Add a dark theme. Inside the media query, redefine the colour tokens on `:root`, with six-digit hex colours like the light theme:

- a **dark background**, and a surface and border that are slightly lighter than it;
- **text and muted text** that both reach at least 4.5 : 1 against the background;
- an **accent** that reaches 4.5 : 1 against the background, and an **on-accent** colour that reaches 4.5 : 1 against the accent (a dark accent text on a light accent is fine).

To see it without changing your computer's settings: in DevTools press **Ctrl+Shift+P**, type `dark`, and choose *Emulate CSS prefers-color-scheme: dark*. Use the colour picker's contrast ratio to check your choices. Commit when it's done.

```check
page playground/site/index.html "(() => { let dark = null; for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) if (rule.media && rule.media.mediaText.includes('prefers-color-scheme: dark')) for (const inner of rule.cssRules) if (inner.selectorText === ':root') dark = inner.style; return dark !== null && dark.getPropertyValue('--color-bg').trim() !== ''; })()" true server=static label="a dark media query sets --color-bg on :root" -- Put a :root rule that sets --color-bg inside @media (prefers-color-scheme: dark).
page playground/site/index.html "(() => { const lum = (hex) => { const h = hex.trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); }; let dark = null; for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) if (rule.media && rule.media.mediaText.includes('prefers-color-scheme: dark')) for (const inner of rule.cssRules) if (inner.selectorText === ':root') dark = inner.style; return lum(dark.getPropertyValue('--color-bg')) < 0.1; })()" true server=static label="the dark background really is dark"
page playground/site/index.html "(() => { const lum = (hex) => { const h = hex.trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); }; const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }; let dark = null; for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) if (rule.media && rule.media.mediaText.includes('prefers-color-scheme: dark')) for (const inner of rule.cssRules) if (inner.selectorText === ':root') dark = inner.style; const v = (n) => dark.getPropertyValue(n); return ratio(v('--color-text'), v('--color-bg')) >= 4.5 && ratio(v('--color-muted'), v('--color-bg')) >= 4.5; })()" true server=static label="text and muted text reach 4.5 : 1 on the dark background" -- Lighten --color-text and --color-muted in the dark theme until the colour picker shows a tick.
page playground/site/index.html "(() => { const lum = (hex) => { const h = hex.trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); }; const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }; let dark = null; for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) if (rule.media && rule.media.mediaText.includes('prefers-color-scheme: dark')) for (const inner of rule.cssRules) if (inner.selectorText === ':root') dark = inner.style; const v = (n) => dark.getPropertyValue(n); return ratio(v('--color-accent'), v('--color-bg')) >= 4.5 && ratio(v('--color-on-accent'), v('--color-accent')) >= 4.5; })()" true server=static label="the accent reads on the background, and button text reads on the accent" -- The dark theme's accent usually needs to be lighter than the light theme's.
git-clean -- Commit it: git commit -am "Add a dark theme"
```

These checks read your dark tokens and compute their contrast, so they prove the theme is readable. Whether it's *pleasant* is for you to judge in the browser.

```hints
nudge: The light theme's `:root` lists eight colour tokens. The dark theme sets the same eight names, inside the media query.
concept: Rules inside `@media (prefers-color-scheme: dark)` apply only in dark mode, and come later in the file than the light `:root`, so with equal specificity they win (the tie-breaking law). Dark themes usually use a very dark blue-grey rather than pure black, light grey text rather than pure white, and a lighter, softer accent.
shape: `@media (prefers-color-scheme: dark) { :root { --color-text: …; --color-muted: …; --color-bg: …; …all eight… } }`, at the end of the file.
answer: ~~~css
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
~~~
```
