---
series: css-box-model
level: 3
title: Border & Outline
lang: css
---

# Border & Outline

Borders are part of the box model — they occupy space and affect layout. Outlines look like borders but do not affect layout at all. Understanding the difference determines which you reach for.

## Border shapes and styles

Try changing `border-style` to `dashed`, `dotted`, or `double`. Change `border-radius` to `50%` to make a circle.

```html
<div id="card">Edit the CSS and watch me change</div>
```

```css
#card {
  width: 200px;
  padding: 24px;
  border: 4px solid #3b82f6;
  border-radius: 12px;
  background: #1e293b;
  color: #e2e8f0;
  font-family: system-ui;
  text-align: center;
}
```

## Per-side borders

Each side can have a different width, style, and colour. The left blue bar pattern is one of the most common UI decorations in dashboards and alert components.

```html
<div class="alert" id="info">Info — border-left accent</div>
<div class="alert" id="warn">Warning — thicker top border</div>
<div class="alert" id="pill">Pill button shape</div>
```

```css
.alert { padding: 12px 16px; margin-bottom: 8px; font-family: system-ui; color: #e2e8f0; background: #1e293b; }
#info  { border-left: 4px solid #3b82f6; border-right: none; border-top: none; border-bottom: none; }
#warn  { border-top: 4px solid #f59e0b; border-bottom: 1px solid #475569; border-left: none; border-right: none; }
#pill  { border-radius: 9999px; border: 2px solid #6366f1; display: inline-block; }
```

**CS lens:** Border is part of the box model. Each pixel of border width is added to (or subtracted from, with `border-box`) the rendered element size. Border always sits between padding and margin.

## Outline — visible but takes no space

`outline` looks like a border but is painted outside the border-box and takes up **no space**. Shift the layout never. This is why focus rings use `outline` — showing them should never move other elements.

```html
<button id="btn-border">border: 2px — shifts layout</button>
<button id="btn-outline">outline: 2px — no shift</button>
<p id="note">The border button is slightly larger. The outline button is identical in size to an unfocused button.</p>
```

```css
button { padding: 10px 20px; margin: 8px; font-family: system-ui; background: #1e293b; color: #e2e8f0; cursor: pointer; font-size: 14px; }
#btn-border  { border: 4px solid #3b82f6; }
#btn-outline { border: 1px solid #334155; outline: 4px solid #3b82f6; outline-offset: 3px; }
#note { color: #94a3b8; font-size: 12px; font-family: system-ui; }
```

```check
A 100px wide box gets `outline: 4px solid`. How wide is it now, as far as the layout is concerned?
- [x] Still 100px :: An outline is drawn outside the border without taking space, so nothing around it moves.
- [ ] 108px :: That is what `border: 4px solid` would do in `content-box`. An outline takes no space.
- [ ] 104px :: An outline is drawn on all sides, but it never changes the box's size.
```

## box-shadow — depth and focus rings without layout impact

`box-shadow` is also paint-only. Use it for card elevation or as a focus indicator alternative to `outline`. Try editing the blur and spread values.

```html
<div id="raised">Elevated card — box-shadow for depth</div>
<input id="focused" type="text" value="Focused input — inset shadow ring" />
```

```css
#raised  { padding: 20px; background: #1e293b; color: #e2e8f0; font-family: system-ui; box-shadow: 0 4px 6px rgba(0,0,0,0.4), 0 10px 20px rgba(0,0,0,0.3); border-radius: 8px; margin-bottom: 12px; }
#focused { display: block; padding: 10px; background: #0f172a; color: #e2e8f0; border: 1px solid #334155; font-family: system-ui; font-size: 14px; box-shadow: inset 0 0 0 2px #3b82f6; width: 100%; box-sizing: border-box; outline: none; }
```

**SE lens:** Never remove `outline: none` without providing a custom focus indicator. Keyboard users rely on focus styles to navigate. Replacing the browser outline with a custom `box-shadow` or styled `outline` is fine — removing it entirely is an accessibility failure.

**Common mistakes:**
- Using `border-radius` and expecting child elements to be clipped — add `overflow: hidden` to the parent to clip children to the rounded corners.
- Setting `border: none` on an input to remove styles — this also removes the focus ring. Always provide a replacement focus style.
- Confusing `outline` and `border` when debugging layout shifts — if adding a visible ring shifts the layout, it is a border. If it does not, it is an outline.

**Debug tip:** In DevTools, outlines don't appear in the box model diagram (they take no space) but are visible in the Styles panel. If a focus ring is invisible, check for `outline: none` or `outline: 0` set in a CSS reset.

**Next:** Overflow — what happens when content is bigger than its container, and how `hidden`, `auto`, and `scroll` each handle it.

## Challenge: borders

Give the card its borders:

1. a `2px solid rgb(51, 65, 85)` border all round
2. but a thicker top border, `4px solid rgb(59, 130, 246)`
3. corners rounded by `8px`
4. `24px` of padding

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Write the all-round `border` first, then `border-top` after it: the later declaration replaces the top side only.
---
In the other order, `border` would come second and reset the top too.
---
`border-radius: 8px` rounds all four corners.
```

```html
<div id="card" data-check="card">Card content</div>
```

```challenge
#card {
  /* Apply border, border-top, border-radius, and padding */
}
```

```solution
#card {
  border: 2px solid rgb(51, 65, 85);
  border-top: 4px solid rgb(59, 130, 246);
  border-radius: 8px;
  padding: 24px;
}
```

```test page
widths: 1024
props: border-top-width border-top-color border-right-width border-right-color border-top-left-radius
```

## Challenge: ring_without_shift

The selected card gets a highlight ring. The starting CSS draws it with a `3px` border, so the selected card grows and pushes the next card down.

Draw the ring with an `outline` instead, `3px solid #2563eb`, so the cards stay exactly where they were.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
A border is part of the box; adding one makes the box bigger. An outline is drawn outside and takes no space.
---
`outline` takes the same three values as `border`: `outline: 3px solid #2563eb`.
---
Replace the `border` declaration in `.selected`; nothing else changes.
```

```html
<div class="card" data-check="first card">Basic plan</div>
<div class="card selected" data-check="selected card">Pro plan</div>
<div class="card" data-check="third card">Team plan</div>
```

```challenge
.card {
  padding: 12px;
  margin: 8px;
  background: #f1f5f9;
}

.selected {
  border: 3px solid #2563eb;
}
```

```solution
.card {
  padding: 12px;
  margin: 8px;
  background: #f1f5f9;
}

.selected {
  outline: 3px solid #2563eb;
}
```

```test page
widths: 1024
props: outline-style outline-width outline-color
```
