---
series: css-flexbox
level: 5
title: gap and order
lang: css
---

# gap and order

`gap` is the clean way to add space between flex items. `order` lets you change the visual order of items without touching the HTML. Together they give you fine-grained control over spacing and sequence.

## gap — space between items

`gap` sets the space between flex items. It is simpler and less error-prone than margins because it only applies *between* items — no extra space at the start or end of the container.

```html
<p class="lbl">No gap — items touching</p>
<div class="row no-gap">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
</div>

<p class="lbl">gap: 8px — tight</p>
<div class="row gap-8">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
</div>

<p class="lbl">gap: 24px — generous</p>
<div class="row gap-24">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
</div>

<p class="lbl">column-gap: 32px; row-gap: 8px — different axes</p>
<div class="row wrap-gap">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
  <div class="item">D</div><div class="item">E</div>
</div>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
.lbl  { color: #64748b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 12px 0 4px; }
.row  { display: flex; flex-wrap: wrap; background: #1e293b; padding: 10px; border-radius: 8px; margin-bottom: 6px; }
.item { background: #6366f1; color: white; padding: 10px 18px; border-radius: 4px; font-weight: 700; font-size: 13px; }
.no-gap  { gap: 0; }
.gap-8   { gap: 8px; }
.gap-24  { gap: 24px; }
.wrap-gap { column-gap: 32px; row-gap: 8px; }
```

`gap: 16px` applies equally to both row and column gaps. `gap: 8px 16px` sets row-gap then column-gap. `row-gap` and `column-gap` can be set independently for wrapping layouts.

**CS lens:** `gap` works identically in Grid and Flexbox — it replaced the Grid-only `grid-gap` property and was extended to Flexbox. Using `margin` to space items is an older pattern; `gap` is the preferred modern approach because it doesn't add space before the first item or after the last.

## gap vs margin — why gap wins

Using `margin-right` on flex items to create gutters adds extra space at the end of each row. `gap` avoids this. Compare:

```html
<p class="lbl">margin-right approach — unwanted space after last item</p>
<div class="row margin-way">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
</div>

<p class="lbl">gap approach — clean, no extra space</p>
<div class="row gap-way">
  <div class="item">A</div><div class="item">B</div><div class="item">C</div>
</div>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
.lbl  { color: #64748b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 12px 0 4px; }
.row  { display: flex; background: #1e293b; padding: 10px; border-radius: 8px; margin-bottom: 6px; }
.item { background: #6366f1; color: white; padding: 10px 18px; border-radius: 4px; font-weight: 700; font-size: 13px; }
.margin-way .item { margin-right: 16px; } /* last item still gets 16px right margin */
.gap-way { gap: 16px; }                   /* no space outside the items */
```

## order — changing visual sequence

`order` changes the visual order of flex items without changing the HTML. Default order is `0` — higher values move items later, negative values move them earlier. This is useful for responsive design: reorder items at different breakpoints.

```html
<div class="row">
  <div class="item" id="a">A (order: 3)</div>
  <div class="item" id="b">B (order: 1)</div>
  <div class="item" id="c">C (order: 2)</div>
  <div class="item" id="d">D (order: -1 — goes first)</div>
</div>
<p class="note">HTML order: A, B, C, D — Visual order: D, B, C, A</p>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.row  { display: flex; gap: 8px; background: #1e293b; padding: 12px; border-radius: 8px; }
.item { background: #6366f1; color: white; padding: 12px 16px; border-radius: 6px; font-weight: 700; font-size: 13px; }
#a { order: 3; }
#b { order: 1; }
#c { order: 2; }
#d { order: -1; background: #dc2626; }
.note { color: #64748b; font-size: 13px; margin-top: 8px; }
```

**CS lens:** `order` only affects visual rendering — the DOM order stays the same. Tab navigation, screen readers, and `querySelector` all follow DOM order. This means `order` can create a mismatch between the visual order and the keyboard/accessibility order. Use it sparingly and test with keyboard navigation.

## Responsive reorder — the hero pattern

On mobile (narrow), show content first and image second. On desktop (wide), show image first and content second — pure CSS, no JavaScript.

```html
<div class="hero">
  <div class="content" id="content">
    <h2>Learn flexbox</h2>
    <p>Content appears first in DOM and on mobile. Image is pushed after it.</p>
    <button>Get started</button>
  </div>
  <div class="image" id="image">
    <div class="img-placeholder">Image</div>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.hero { display: flex; gap: 24px; background: #1e293b; padding: 24px; border-radius: 12px; }
.content { flex: 1; order: 2; }  /* visual order: second */
.image   { flex: 0 0 160px; order: 1; }  /* visual order: first */
.content h2 { color: #e2e8f0; margin: 0 0 8px; }
.content p  { color: #94a3b8; font-size: 14px; line-height: 1.5; margin: 0 0 12px; }
.content button { background: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; }
.img-placeholder { background: #334155; border-radius: 8px; height: 100%; min-height: 100px; display: flex; align-items: center; justify-content: center; color: #475569; font-weight: 600; }
```

**SE lens:** `order` is a visual-only operation — it is safe for cosmetic reordering where the content makes sense in both orders. Never use it to hide the actual logical sequence of content from assistive technology.

**Common mistakes:**
- Using `margin` instead of `gap` for gutters — margin accumulates at the container edges.
- Using `order` for tab order control — it only affects visual rendering, not focus order. Use `tabindex` or reorder the DOM for focus control.

**Debug tip:** In DevTools, flex items show their `order` value in the Flexbox inspector. You can see the visual order highlighted with numbers.

**Next:** Real-world flex patterns — sticky footer, split sidebar layout, holy grail.

```check
A link styled with `order: -1` shows first. Which link does the Tab key reach first?
- [ ] The one shown first :: `order` changes only where items are drawn, not the order of the HTML.
- [x] The first one in the HTML :: Keyboard and screen-reader order follow the source, which is why `order` should be used with care.
- [ ] It depends on the browser :: All browsers follow the HTML order for Tab.
```

## Challenge: gap_and_order

1. `.row`: a flex row with `20px` gaps
2. `#first-visual`, second in the HTML, shows first
3. `#last-visual` shows last

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`order` defaults to 0. A lower number comes earlier, a higher one later.
---
`#first-visual { order: -1; }` moves it before all the 0s.
---
`#last-visual` is already last in the HTML; give it a high `order` anyway, so it stays last if items are added.
```

```html
<div class="row" data-check="row">
  <div class="box" id="html-first" data-check="html 1st">HTML 1st</div>
  <div class="box" id="first-visual" data-check="visual 1st">HTML 2nd → Visual 1st</div>
  <div class="box" id="html-third" data-check="html 3rd">HTML 3rd</div>
  <div class="box" id="last-visual" data-check="visual last">HTML 4th → Visual last</div>
</div>
```

```challenge
.row {
  background: #1e293b;
  padding: 12px;
  border-radius: 8px;
}

.box {
  background: #6366f1;
  color: white;
  padding: 12px 16px;
  border-radius: 6px;
  font-family: system-ui;
  font-weight: 600;
  font-size: 13px;
}

/* Set gap on .row, order on #first-visual and #last-visual */
```

```solution
.row {
  display: flex;
  gap: 20px;
  background: #1e293b;
  padding: 12px;
  border-radius: 8px;
}

.box {
  background: #6366f1;
  color: white;
  padding: 12px 16px;
  border-radius: 6px;
  font-family: system-ui;
  font-weight: 600;
  font-size: 13px;
}

#first-visual {
  order: -1;
}

#last-visual {
  order: 10;
}
```

```test page
widths: 1024
props: display
```

## Challenge: hero_reorder

The hero has its text first in the HTML, then the image. On a desktop they sit side by side, text on the left, `24px` apart. On a phone (below `600px`) they stack, with the **image on top**.

The grader checks 375px and 1024px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Desktop first: `.hero { display: flex; gap: 24px; }`.
---
In `@media (max-width: 600px)`, switch to `flex-direction: column` and give the image `order: -1`.
---
`order` only changes the drawing order, so the text still comes first for screen readers.
```

```html
<section class="hero" data-check="hero">
  <div class="text" data-check="text"><h2 style="margin:0;">Learn CSS by building</h2><p>Short lessons, real pages.</p></div>
  <div class="image" data-check="image"></div>
</section>
```

```challenge
.image {
  width: 240px;
  height: 140px;
  background: #94a3b8;
}
```

```solution
.hero {
  display: flex;
  gap: 24px;
}

.image {
  width: 240px;
  height: 140px;
  background: #94a3b8;
}

@media (max-width: 600px) {
  .hero {
    flex-direction: column;
  }

  .image {
    order: -1;
  }
}
```

```test page
widths: 375 1024
props: display
```
