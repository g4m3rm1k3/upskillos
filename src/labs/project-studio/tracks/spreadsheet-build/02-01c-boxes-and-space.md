---
title: Styling 3 — Boxes and Space
runtime: none
teaches: box model, box-sizing, custom properties, rem, spacing scale, max-width
uses: css
---

### The story so far

The portfolio page has its HTML (Styling 1) and a stylesheet, `playground/site/style.css` (Styling 2): the system font, a softened black, blue links, and dark, semi-bold nav links. Styling 2 also gave you the laws for which rule wins: specificity first, then order, and inheritance last.

### What this lesson builds

Space, on purpose. By the end, the portfolio's stylesheet has:

| what | where it comes from |
|---|---|
| boxes that are exactly as wide as you say | `box-sizing: border-box` on every element |
| five named sizes, used for every gap on the page | a **spacing scale** of custom properties: `--space-1` (4px) to `--space-5` (48px) |
| project cards with padding, a thin border and round corners | `.card`, using the scale |
| text held to a centred column, at most 960px wide | `main` with `max-width` and `auto` margins |

Ask a designer what separates a page that looks professional from one that looks hacked together, and the most common answer is **space**: consistent gaps, generous margins, text that never touches an edge. This lesson is about where space comes from in CSS, and how to keep it consistent.

## Four boxes inside each other

The browser draws every element as a rectangle made of four layers, from the inside out:

```text
┌───────────────── margin ─────────────────┐
│  ┌────────────── border ──────────────┐  │
│  │  ┌─────────── padding ─────────┐   │  │
│  │  │          content            │   │  │
│  │  └─────────────────────────────┘   │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

- **content**: the text or child elements;
- **padding**: space *inside* the border, between it and the content (it takes the element's background colour);
- **border**: the line around it, which can be zero wide;
- **margin**: space *outside* the border, pushing neighbours away (always transparent).

This is the **box model**, and nearly every "why is there a gap here?" question is answered by finding which of the four it is. DevTools draws the four boxes for any element you click: at the bottom of the Styles pane, or in the **Computed** tab.

The properties take one to four values, going clockwise from the top: `padding: 20px` is all four sides; `padding: 10px 20px` is top and bottom 10, left and right 20; `padding: 1px 2px 3px 4px` is top, right, bottom, left.

Give the project cards a box. Add this rule to the end of `playground/site/style.css`:

```css file=playground/site/style.css
body {
  font-family: system-ui, sans-serif;
  color: #1f2933;
}

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.card {
  width: 300px;
  padding: 20px;
  border: 2px solid #e4e7eb;
}
```

`.card` selects every element with the class `card`: the three `<article>`s. Move the sliders first, and watch which part of the drawing grows:

```figure
name: web/Box
caption: A card of 300px with your padding and border. Which slider changes the size on the screen, and which only pushes the neighbours away?
props: {"width": 300, "padding": 12, "border": 4, "margin": 16}
```

Now your card, which has other numbers. Before you refresh, work this out:

```predict
question: The card has `width: 300px`, `padding: 20px` and a 2px border. How wide is it on the screen, in pixels, from the outside of one border to the outside of the other?
answer: 344
explain: By default, `width` sets the width of the **content** only. Padding and border are added outside it: 20 + 2 on each side, so 300 + 2 × 22 = 344. (Margin isn't counted: it's space outside the box.)
verify: page playground/site/index.html "document.querySelector('.card').offsetWidth"
```

```check
page playground/site/index.html "document.querySelector('.card').offsetWidth" 344 label="each card is 344px wide on screen"
```

## box-sizing: border-box

"Width means the content's width" sounds logical and is miserable in practice: every time you change a card's padding, its outside size changes, and layouts that depended on it break. So almost every site in the world starts its stylesheet with this rule. Add it at the top:

```css file=playground/site/style.css
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  color: #1f2933;
}

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.card {
  width: 300px;
  padding: 20px;
  border: 2px solid #e4e7eb;
}
```

- **`*`** selects every element. (Its specificity is zero, so any other rule beats it.)
- **`*::before, *::after`** select the extra boxes CSS can add before and after an element's content. You won't use them yet; including them means every box on the page follows the same rule.
- **`box-sizing: border-box`** makes `width` mean the width **including** padding and border. The padding then eats into the content instead of growing the box.

```predict
question: With `box-sizing: border-box`, how wide is the card on screen now?
answer: 300
explain: `width` now includes the padding and the border, so the outside of the box is exactly 300px, and the content shrinks to 300 − 44 = 256px to make room.
verify: page playground/site/index.html "document.querySelector('.card').offsetWidth"
```

```check
page playground/site/index.html "document.querySelector('.card').offsetWidth" 300 label="each card is now exactly 300px wide"
page playground/site/index.html "getComputedStyle(document.querySelector('p')).boxSizing" border-box label="every element uses border-box"
```

## Break it: 100% plus something {#break-it}

**Break it.** Why did "almost every site in the world" need that rule? Take it away and see. In `style.css`, change `border-box` to `content-box`, and in the `.card` rule change the width to `width: 100%`. Refresh, and look at the bottom of the window: there's a scrollbar, and the cards stick out on the right.

```predict
question: The column is 500px wide. A card inside it has width: 100%, padding 20px and a 2px border, with content-box. By how many pixels does it stick out?
answer: 44
explain: 100% of 500 is 500, and that's the content alone. Padding and border come on top: 2 × (20 + 2) = 44. The more careful you are with "take the full width", the more certainly it's too wide.
verify: page playground/site/index.html "(() => { document.body.innerHTML = '<div style=\"width:500px\"><p style=\"box-sizing:content-box;width:100%;padding:20px;border:2px solid;margin:0;max-width:none\">x</p></div>'; return document.querySelector('p').offsetWidth - 500; })()"
```

Before `border-box`, people worked it out by hand: 456px, so that 456 + 44 makes 500. Then somebody changed the padding, and it was wrong again. With `border-box`, `100%` means what it says, whatever the padding is. Change both lines back (`border-box`, and `width: 300px`).

## A spacing scale

Designers don't pick spacing one element at a time. They choose a short list of sizes (a **scale**) and use only those, so gaps repeat across the page and the eye reads it as orderly. Five sizes cover most pages.

CSS lets you name values once and use them everywhere, with **custom properties** (also called *CSS variables*): a name starting with `--`, set like any property, and read with `var(--name)`.

Why 4, 8, 16, 24 and 48, and not 10, 20, 30, 40, 50? The eye judges sizes by **ratio**. From 4 to 8 is an obvious step, since it's double. From 44 to 48 is 4 pixels too, and nobody sees it. So a useful scale grows in ratios, with every step clearly bigger than the last:

```trace python Steps you can see
def steps(name, sizes):
    print(name)
    for small, large in zip(sizes, sizes[1:]):
        ratio = large / small
        print(f"   {small:2} -> {large:2}  x{ratio:.2f}", "" if ratio >= 1.4 else "hard to tell apart")

steps("equal steps", [10, 20, 30, 40, 50])
steps("this lesson's scale", [4, 8, 16, 24, 48])
> Which steps of the first list are hard to tell apart, and why the ones at the end?
```

A short list also saves you decisions. "How much space here?" had hundreds of answers, and now it has five, and two of those are obviously wrong.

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
  color: #1f2933;
}

a {
  color: #2563eb;
}

nav a {
  color: inherit;
  text-decoration: none;
  font-weight: 600;
}

.card {
  padding: var(--space-4);
  border: 1px solid #e4e7eb;
  border-radius: 0.5rem;
  margin-bottom: var(--space-3);
}
```

- **`:root`** selects the page's outermost element, `<html>`. Custom properties set there are inherited by every element, so every rule can read them. They're the page's **design tokens**: the named decisions a design is built from.
- **`rem`** is a size relative to the root element's font size, which is 16px unless the reader has changed it, so `1rem` is 16px and `3rem` is 48px. Styling 4 explains why sizes in `rem` are kinder than pixels.
- **`body { margin: 0; }`** removes the 8px margin the browser puts around every page. You'll set the page's space yourself, from the scale.
- The card loses its fixed width (Styling 6 lays the cards out), keeps padding from the scale, gets a thinner border, rounded corners (**`border-radius`**), and a margin to separate it from the next card.

Change `--space-4` to `3rem` and refresh: every card's padding grows at once. Change it back. That's the point of tokens: one decision, written once.

```check
page playground/site/index.html "getComputedStyle(document.querySelector('.card')).paddingTop" 24px label="cards are padded by --space-4 (1.5rem, 24px)"
page playground/site/index.html "getComputedStyle(document.querySelector('.card')).borderTopLeftRadius" 8px label="cards have rounded corners"
page playground/site/index.html "getComputedStyle(document.body).marginTop" 0px label="the body has no margin"
page playground/site/index.html "getComputedStyle(document.documentElement).getPropertyValue('--space-5').trim()" 3rem label="the scale is on :root"
```

## Two margins that make one {#margins-that-collapse}

There's one more rule about space, and it has puzzled everybody who ever wrote CSS. A heading has a margin of 20px below it. The paragraph under it has a margin of 30px above.

```predict
question: How many pixels of space are there between the two?
answer: 30
explain: Not 50. Where a margin below meets a margin above, the browser uses the larger one, not the sum. It's called margin collapse.
verify: page playground/site/index.html "(() => { document.body.innerHTML = '<h2 style=\"margin:0 0 20px\">a</h2><p style=\"margin:30px 0 0\">b</p>'; return Math.round(document.querySelector('p').getBoundingClientRect().top - document.querySelector('h2').getBoundingClientRect().bottom); })()"
```

Why would anybody design that? Think of ten paragraphs, each with 16px above and below. With a sum, there would be 32px between them, but only 16 before the first one. The larger-of-the-two rule gives 16 everywhere. A margin says "keep at least this much distance from others", and two such wishes are both granted by the larger one.

It only happens between blocks stacked in normal flow. It never happens to padding, never sideways, and not inside a flex or grid container (Styling 5 and 6). To avoid the question altogether, this course gives margins in **one direction only**, below. Then two never meet.

## A readable column

On a wide screen the text runs from one edge of the window to the other. Long lines are hard to read: the eye loses its place going back to the start of the next line. Hold the content to a column, and centre it:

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
  color: #1f2933;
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
```

- **`max-width: 60rem`**, not `width`: on a wide screen `main` is 960px, and on a narrow one it simply fills the screen. `width` would force 960px on a phone and make the page scroll sideways.
- **`margin: 0 auto`**: 0 top and bottom, `auto` left and right. A block with a limited width and `auto` side margins is centred: the browser shares the leftover space equally. In a window 1,280px wide, `main` takes 960px, which leaves 320px over, so each `auto` margin becomes 160px. In a window 1,000px wide, the margins become 20px each. In one 800px wide, `max-width` doesn't apply (main fills the 800px), nothing is left over, and the margins are 0.
- **`padding: 0 var(--space-3)`** keeps the text off the screen's edges when the window is narrower than 60rem.

```trace python Where does the space go?
def centred(window, max_width):
    width = min(window, max_width)
    left_over = window - width
    return width, left_over // 2

for window in [1920, 1280, 1000, 800]:
    width, margin = centred(window, 960)
    print(f"window {window}: main {width}, margin {margin} on each side")
> What if only the left margin were auto? Change the last line of centred.
```

`min` is all there is to `max-width`: the smaller of "all the room" and "the limit". And `auto` means "take what's left over". With two of them, they share it.

Make the window narrow and wide, and watch the column.

```check
page playground/site/index.html "document.querySelector('main').getBoundingClientRect().width <= 960" true label="main is at most 60rem (960px) wide"
page playground/site/index.html "(() => { const r = document.querySelector('main').getBoundingClientRect(); return Math.abs(r.left - (document.documentElement.clientWidth - r.right)) < 2; })()" true label="main is centred"
page playground/site/index.html "(async () => { const f = document.createElement('iframe'); f.style.cssText = 'width: 400px; height: 600px; border: 0'; f.src = location.href; document.body.append(f); await new Promise((done) => (f.onload = done)); return f.contentDocument.querySelector('main').getBoundingClientRect().width <= 400; })()" true server=static label="on a screen 400px wide, main fits the screen" -- max-width, not width: a fixed width doesn't shrink on a small screen.
```

That last check loads your page inside a 400px-wide frame, like a phone's screen, and measures `main` there. Styling 7 makes testing on small screens a habit.

## Commit

```powershell
git commit -am "Give the portfolio a box model, a spacing scale and a column"
```

```check
git-clean
```

## Your turn: room to breathe

The sections run into each other, and the header's text touches the edge of the window. Using only sizes from the scale:

- give every section in `main` space above and below it of `--space-5`, and no extra space at the sides (`main` already has that);
- give the `header` padding of `--space-3` on all four sides.

Refresh and compare: the page should already look calmer. Commit when it's done.

```check
page playground/site/index.html "[...document.querySelectorAll('main > section')].every((s) => getComputedStyle(s).paddingTop === '48px' && getComputedStyle(s).paddingBottom === '48px')" true label="every section has 48px (--space-5) above and below"
page playground/site/index.html "[...document.querySelectorAll('main > section')].every((s) => getComputedStyle(s).paddingLeft === '0px')" true label="no extra space at the sides of sections"
page playground/site/index.html "['Top', 'Right', 'Bottom', 'Left'].every((side) => getComputedStyle(document.querySelector('header'))['padding' + side] === '16px')" true label="the header has 16px (--space-3) on every side"
contains playground/site/style.css "var(--space-5)" label="the sections' space comes from the scale" -- Use var(--space-5), not 48px or 3rem.
git-clean -- Commit it: git commit -am "Give the sections room"
```

The checks measure the space. Whether the page now *feels* better is your judgement, and training that judgement is the real exercise: try `--space-4` instead of `--space-5` for the sections, and see which you prefer.

```hints
nudge: Two new rules: one for the sections, one for the header. Which part of the box model is it, padding or margin?
concept: Padding is space inside the element, which keeps a background with it if one is added later; for space around content, it's the usual choice. The shorthand with two values is top-and-bottom, then left-and-right. `main section` selects sections inside `main`.
shape: `main section { padding: <top and bottom> <sides>; }` and `header { padding: <all four>; }`, with `var(--space-…)` values.
answer: ~~~css
header {
  padding: var(--space-3);
}

main section {
  padding: var(--space-5) 0;
}
~~~
```
