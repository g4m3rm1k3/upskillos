---
series: css-layout
level: 7
title: Stacking Contexts and z-index
lang: css
---

# Stacking Contexts and z-index

When elements overlap, the browser needs rules for which element is painted on top. `z-index` controls paint order, but only within a **stacking context** — an isolated layer in the paint tree. Understanding stacking contexts explains every case where `z-index: 9999` still appears behind another element.

## z-index controls paint order

`z-index` applies to positioned elements and controls their paint order within a stacking context. Higher values paint on top. Run this and change the `z-index` values to see which element wins.

```html
<div id="container">
  <div id="a">A — z-index: 1</div>
  <div id="b">B — z-index: 2</div>
  <div id="c">C — z-index: 3</div>
</div>
```

```css
#container { position: relative; height: 120px; }
#a { position: absolute; top: 10px;  left: 10px;  width: 160px; height: 80px; background: #3b82f6; color: white; z-index: 1; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
#b { position: absolute; top: 30px;  left: 60px;  width: 160px; height: 80px; background: #6366f1; color: white; z-index: 2; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
#c { position: absolute; top: 50px;  left: 110px; width: 160px; height: 80px; background: #ec4899; color: white; z-index: 3; display: flex; align-items: center; justify-content: center; font-family: system-ui; border-radius: 6px; }
```

Without positioning, elements in the same stacking context are painted in document order — later elements on top. Positioned elements (any value other than `static`) are painted above non-positioned elements even without an explicit `z-index`.

**CS lens:** The browser builds a stacking context tree before painting. Each stacking context is flattened and composited onto its parent as a single bitmap. `z-index` comparisons only happen within the same stacking context.

## What creates a stacking context

Many CSS properties create a new stacking context. Once created, the z-index of children inside is scoped to that context — children can never appear above elements in a higher context regardless of their z-index value.

```html
<div id="page" style="font-family:system-ui;position:relative;">
  <div id="low-parent">
    <div id="high-child">z-index: 9999 inside low-parent</div>
  </div>
  <div id="high-other">z-index: 10 — but wins because parent context is higher</div>
</div>
```

```css
#low-parent  { position: relative; z-index: 1;    background: #1e293b; padding: 16px; width: 280px; color: #e2e8f0; }
#high-child  { position: relative; z-index: 9999; background: #3b82f6; color: white; padding: 8px; margin-top: 8px; }
#high-other  { position: relative; z-index: 10;   background: #ec4899; color: white; padding: 24px; width: 240px; margin-top: -20px; margin-left: 20px; }
```

Other properties that create a stacking context: `opacity < 1`, `transform`, `filter`, `will-change: transform`, `isolation: isolate`.

```check
Which of these makes an element a stacking context?
- [ ] `position: relative` on its own :: Positioning alone isn't enough; it needs a `z-index` other than `auto` too.
- [x] `opacity: 0.99` :: Any opacity below 1 creates a stacking context, which is why fading an element can change what overlaps what.
- [ ] `display: block` :: Display types other than flex/grid children with z-index don't create one.
```

## isolation: isolate — scope without side effects

`isolation: isolate` creates a stacking context with no visual side effects — no transform, no opacity change. Use it to scope z-index values to a component so they don't interact with the rest of the page.

```html
<div id="component">
  <div id="tooltip">I am z-index: 100 but scoped to #component</div>
  <div id="content">Component content</div>
</div>
<div id="outside">Outside element at z-index: 50 — isolation means the tooltip can't bleed above me if I were in a higher stacking context</div>
```

```css
#component { isolation: isolate; background: #1e293b; padding: 16px; color: #e2e8f0; font-family: system-ui; position: relative; margin-bottom: 8px; }
#tooltip   { position: absolute; top: -10px; right: 8px; background: #6366f1; color: white; padding: 4px 8px; font-size: 12px; z-index: 100; border-radius: 4px; }
#content   { padding-top: 8px; }
#outside   { background: #0f172a; color: #94a3b8; padding: 12px; font-family: system-ui; font-size: 13px; }
```

**SE lens:** Stacking context bugs are among the most confusing in CSS. The symptom is always: "Why is my `z-index: 9999` element appearing below that other element?" The diagnosis is always: find the stacking context ancestor of both elements and compare *those* z-index values. Fix the context, not the value.

**Common mistakes:**
- Setting `z-index` on a non-positioned element and expecting it to work — `z-index` is ignored on `position: static` elements. Add `position: relative`.
- Applying `opacity`, `transform`, or `filter` to a container without realising it creates a stacking context that caps the z-index of all children.
- Trying to solve z-index problems by increasing the value — if two elements are in different stacking contexts, the child's z-index is irrelevant.

**Debug tip:** Open DevTools → Layers panel (or in Elements panel, look for the "Stacking context" indicator). Select the element that isn't appearing correctly and find its stacking context root. Then compare that z-index to the competing element's stacking context root.

**Next:** CSS Flexbox — now that you understand the layout foundation (normal flow, BFCs, positioning, stacking), flexbox builds a clean one-dimensional layout system on top of it.

## Challenge: stacking context

Box B comes later in the HTML and overlaps box A, so it paints over it. Reverse that: A must show on top.

1. `#a`: `position: relative`, `z-index: 2`, background `rgb(59, 130, 246)`
2. `#b`: `position: relative`, `z-index: 1`, background `rgb(239, 68, 68)`
3. `#wrapper`: `isolation: isolate`, background `rgb(15, 23, 42)`, so these z-indexes stay inside it

The grader clicks at A's centre and checks that A is what it hits.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Without `z-index`, later elements paint over earlier ones.
---
`z-index` needs a positioned element; the higher number paints on top.
---
`isolation: isolate` makes the wrapper a stacking context without giving it a `z-index` or `position`.
```

```html
<div id="wrapper" style="padding:16px;color:white;" data-check="wrapper">
  <div id="a" style="width:100px;height:60px;margin-bottom:-40px;" data-check="a">A</div>
  <div id="b" style="width:100px;height:60px;margin-left:40px;" data-check="b">B</div>
</div>
```

```challenge
/* Control stacking order */
```

```solution
#a {
  position: relative;
  z-index: 2;
  background-color: rgb(59, 130, 246);
}

#b {
  position: relative;
  z-index: 1;
  background-color: rgb(239, 68, 68);
}

#wrapper {
  isolation: isolate;
  background-color: rgb(15, 23, 42);
}
```

```test page
widths: 1024
props: position z-index background-color isolation on-top
```

## Challenge: blob_behind_text

The card has a decorative orange blob in its bottom corner with `z-index: -1`, meant to sit behind the card's text. Instead it vanishes: it is painted behind the card's own background.

Make the card a stacking context, so the blob stays inside it: above the card's background, still behind its text. The grader clicks at the blob's centre.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
A negative z-index sends an element below its stacking context's background, and here that context is the whole page, so it goes under the card too.
---
If the card is a stacking context, the blob's -1 only counts inside the card: above the card's background, below its content.
---
`.card { isolation: isolate; }` does it without changing anything else.
```

```html
<div class="card" data-check="card">
  <p style="margin:0;">Pro plan</p>
  <div class="blob" data-check="blob"></div>
</div>
```

```challenge
.card {
  position: relative;
  width: 240px;
  min-height: 100px;
  padding: 16px;
  background: #e0e7ff;
}

.blob {
  position: absolute;
  bottom: 8px;
  right: 8px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f59e0b;
  z-index: -1;
}
```

```solution
.card {
  position: relative;
  isolation: isolate;
  width: 240px;
  min-height: 100px;
  padding: 16px;
  background: #e0e7ff;
}

.blob {
  position: absolute;
  bottom: 8px;
  right: 8px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f59e0b;
  z-index: -1;
}
```

```test page
widths: 1024
props: on-top
```
