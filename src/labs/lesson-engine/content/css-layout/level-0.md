---
series: css-layout
level: 0
title: Normal Flow
lang: css
---

# Normal Flow

Before you write a single line of CSS, the browser already has a layout algorithm running. It is called **normal flow** — the default system for placing block and inline elements. Every CSS layout technique (flexbox, grid, positioning) is a modification of or escape from normal flow. Understanding how flow works by default tells you exactly what you are overriding and why.

## Block elements stack vertically

Block-level elements participate in the **block formatting context**. Each block element generates a box that stretches the full width of its containing block, then forces the next element to start below it. Run this and see how two divs stack even though there is room for both on the same line.

```html
<div id="a">Block A</div>
<div id="b">Block B</div>
```

```css
#a { background: #3b82f6; color: white; padding: 16px; }
#b { background: #10b981; color: white; padding: 16px; }
```

A block element claims the full available width even if its content is only a few characters wide. The remaining space is not offered to the next element.

**CS lens:** Normal flow is a sequential layout algorithm. The browser makes one pass through the element tree, top to bottom. Each block element computes its width (from the parent), computes its height (from its content), then records where the next element must start — directly below.

## Inline elements flow horizontally

Inline elements participate in the **inline formatting context**. They flow left to right like words in a sentence, wrapping to the next line when the container runs out of width. Multiple inline elements share the same horizontal line — they never force a line break before or after themselves.

```html
<span id="a">Inline A</span>
<span id="b">Inline B</span>
<span id="c">Inline C</span>
<span id="d">Inline D — this one is longer to show wrapping when the container runs out of room</span>
```

```css
span { background: #3b82f6; color: white; padding: 2px 8px; margin: 2px; }
```

**SE lens:** The reason most beginners fight with CSS is that they expect elements to size and position themselves like desktop UI widgets — side by side, sized to content. Block flow does the opposite by default: full width, stacked. Understanding this default makes every override make sense.

**Common mistakes:**
- Expecting two `<div>` elements to sit side by side in normal flow — they cannot because block elements claim the full width. You need flexbox, grid, `inline-block`, or `float`.
- Setting `width` on an inline element (`<span>`, `<a>`) — inline elements ignore `width` and `height`. Change `display` to `inline-block` or `block` first.
- Confusing content height with full box height — `height: auto` means the content area height, not including how `box-sizing` counts padding.

**Debug tip:** Add `outline: 1px dashed red` to elements you are debugging — outlines take no space and immediately reveal box boundaries. In DevTools, hover over any element in the Elements panel to see its box highlighted on the page.

**Next:** Block formatting contexts — the invisible rules that determine when blocks create isolated layout environments, contain floats, and prevent margin collapse.

```check
The HTML is `<span>One</span><div>Two</div><span>Three</span>`, with nothing else styled. On how many lines does it show?
- [ ] One :: The `<div>` is a block, and a block always starts on a new line and ends the line after it.
- [x] Three :: The block breaks the flow: "One" on its line, the div on its own line, then "Three".
- [ ] Two :: The block ends the line after it as well as before it, so "Three" can't join it.
```

## Challenge: normal_flow

Style the four elements so their block and inline behaviour shows:

1. `#block-a`: a block, background `rgb(59, 130, 246)`, `16px` padding
2. `#block-b`: a block, background `rgb(16, 185, 129)`, `16px` padding
3. `#inline-a`: inline, background `rgb(245, 158, 11)`
4. `#inline-b`: inline, background `rgb(239, 68, 68)`

Look at the preview: the blocks stack and fill the width, the inline pair shares one line.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`display: block` and `display: inline` are the two normal-flow behaviours.
---
Each element gets its own rule with `display`, `background-color` and, for the blocks, `padding`.
---
A `<div>` is a block and a `<span>` inline by default, so the `display` lines state what is already true; the colours show it.
```

```html
<div id="block-a" data-check="block a">Block A</div>
<div id="block-b" data-check="block b">Block B</div>
<span id="inline-a" data-check="inline a">Inline A</span>
<span id="inline-b" data-check="inline b">Inline B</span>
```

```challenge
/* Style block and inline elements */
```

```solution
#block-a {
  display: block;
  background-color: rgb(59, 130, 246);
  padding: 16px;
}

#block-b {
  display: block;
  background-color: rgb(16, 185, 129);
  padding: 16px;
}

#inline-a {
  display: inline;
  background-color: rgb(245, 158, 11);
}

#inline-b {
  display: inline;
  background-color: rgb(239, 68, 68);
}
```

```test page
widths: 1024
props: display background-color
```

## Challenge: menu_rows

The sidebar menu's links sit side by side. In the design each link is its own full-width row, `10px 12px` of padding, so the whole row is clickable.

Change the links' display, and give them the padding.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Links are inline, so they flow along the line like words.
---
`display: block` puts each on its own line and stretches it across the menu's width.
---
`.menu a { display: block; padding: 10px 12px; }`
```

```html
<nav class="menu" style="width:220px;background:#f1f5f9;">
  <a href="#" data-check="home link">Home</a>
  <a href="#" data-check="courses link">Courses</a>
  <a href="#" data-check="settings link">Settings</a>
</nav>
```

```challenge
.menu a {

}
```

```solution
.menu a {
  display: block;
  padding: 10px 12px;
}
```

```test page
widths: 1024
props: display
```
