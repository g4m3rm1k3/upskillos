---
series: css-layout
level: 6
title: The Containing Block
lang: css
---

# The Containing Block

Every CSS element has a **containing block** — the reference rectangle used to compute its position, size, and percentage values. Understanding the rules eliminates the "why is it there?" confusion for all positioning scenarios.

## Normal flow: parent content box

For elements in normal flow (`position: static` or `position: relative`), the containing block is the **content box of the nearest block ancestor**. Percentages resolve against this. Change `#child` width to `50%` and see it take half of `#parent`'s content width.

```html
<div id="parent">
  <div id="child">50% of parent content width</div>
</div>
<p style="color:#94a3b8;font-size:13px;font-family:system-ui;">Parent is 400px wide. Child at 50% = 200px.</p>
```

```css
#parent { width: 400px; padding: 20px; background: #1e293b; }
#child  { width: 50%; background: #6366f1; color: white; padding: 8px; font-family: system-ui; }
```

Note: padding is **not** part of the containing block for normal-flow children. `width: 50%` is 50% of the content width (400px), not the padding box.

**CS lens:** The containing block is a computed value, not a DOM property. During layout, the browser walks the ancestor chain applying the rules and records the result. Percentages for `width`, `height`, `top`, `left`, `margin`, `padding` are all resolved against this stored rectangle.

## Absolute: padding box of nearest positioned ancestor

For `position: absolute`, the containing block is the **padding box** of the nearest ancestor where `position ≠ static`. This means `top: 0; left: 0` aligns with the top-left of the parent's **padding area**, not the content area. Remove `position: relative` from `#box` and watch `#inner` jump to the page corner.

```html
<div id="outer" style="padding:40px;background:#0f172a;">
  <div id="box">
    <div id="inner">top: 0, left: 0</div>
  </div>
</div>
```

```css
#box   { position: relative; width: 300px; height: 160px; padding: 24px; background: #1e293b; color: #e2e8f0; font-family: system-ui; }
#inner { position: absolute; top: 0; left: 0; background: #6366f1; color: white; padding: 4px 8px; font-size: 12px; }
```

## Rules by position value

Each `position` value has a different containing block rule:

```html
<div id="rules" style="font-family:system-ui;font-size:13px;color:#e2e8f0;background:#1e293b;padding:16px;border-radius:8px;line-height:1.8;">
  <strong style="color:#818cf8;">static / relative</strong> → content box of nearest block ancestor<br>
  <strong style="color:#818cf8;">absolute</strong> → padding box of nearest ancestor where position ≠ static<br>
  <strong style="color:#818cf8;">fixed</strong> → viewport (except when ancestor has transform/filter/perspective)<br>
  <strong style="color:#818cf8;">sticky</strong> → scroll container (for the stuck-position reference)
</div>
```

```css
/* No edits needed — this step shows the rule table */
```

```check
`#box` is `300px` wide with `16px` of padding and `position: relative`. An absolute child has `width: 50%`. How wide is the child's box?
- [ ] 150px :: For an absolute element the percentage is of the padding box, which includes the padding.
- [x] 166px :: The padding box is 300 + 16 + 16 = 332px, and half of it is 166px.
- [ ] 134px :: That would be half of the width minus the padding. The padding is added, not taken away.
```

## transform breaks fixed positioning

A transformed ancestor becomes the containing block for `position: fixed` descendants — the fixed element anchors to the transformed element instead of the viewport. Try adding `transform: translateX(0)` to `#wrapper` and see `#modal` shift.

```html
<div id="wrapper">
  <p style="color:#e2e8f0;font-family:system-ui;padding:8px;">Wrapper (try adding transform)</p>
  <div id="modal">Fixed — but to what?</div>
</div>
```

```css
#wrapper { background: #1e293b; padding: 40px; height: 120px; position: relative; /* transform: translateX(0); */ }
#modal   { position: fixed; top: 16px; right: 16px; background: #6366f1; color: white; padding: 8px 16px; border-radius: 6px; font-family: system-ui; }
```

**SE lens:** Containing block rules explain why `position: absolute; inset: 0` fills the positioned parent but not the viewport. They explain why `width: 100%` on an absolute element gives the parent's padding-box width. They explain why a fixed modal inside an animated container breaks.

**Common mistakes:**
- Assuming `top: 0; left: 0` on an absolute element aligns with the content area — it aligns with the padding edge.
- Using `height: 50%` on a child in a parent with `height: auto` — the containing block has no resolved height, so 50% computes to `auto`. The parent needs an explicit height first.
- Applying `transform` to a wrapper and being surprised that fixed children stop being viewport-relative.

**Debug tip:** In Chrome DevTools, select a positioned element and open the Layout panel — it draws a purple dashed border around the containing block. This is the fastest way to verify which ancestor is the actual reference.

**Next:** Stacking contexts and z-index — the rules that determine which element paints on top when elements overlap.

## Challenge: containing block

`#inner` must sit in the bottom-right corner of `#box`, not of the page:

1. `#box`: `position: relative`, background `rgb(30, 41, 59)`
2. `#inner`: `position: absolute`, `bottom: 0` and `right: 0`, half as wide as `#box`, background `rgb(99, 102, 241)`

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`position: relative` on `#box` makes it the containing block for its absolute children.
---
For an absolute element, `width: 50%` is half of the containing block's padding box: the width plus padding.
---
`#inner { position: absolute; bottom: 0; right: 0; width: 50%; background-color: rgb(99, 102, 241); }`
```

```html
<div id="box" style="width:300px;height:200px;padding:16px;" data-check="box">
  <div id="inner" style="height:60px;color:white;padding:8px;" data-check="inner">Inner</div>
</div>
```

```challenge
/* Make #inner position relative to #box */
```

```solution
#box {
  position: relative;
  background-color: rgb(30, 41, 59);
}

#inner {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 50%;
  background-color: rgb(99, 102, 241);
}
```

```test page
widths: 1024
props: position background-color
```

## Challenge: trapped_modal

The modal's backdrop has `position: fixed; inset: 0`, so it should cover the whole window. Instead it covers only the card it sits in.

The card has a `transform` left over from an old animation. Find out why that matters, and fix the card rule.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Normally a fixed element's containing block is the window.
---
An ancestor with a `transform` (even `translate(0, 0)`) becomes the containing block for fixed descendants, so the backdrop is trapped in the card.
---
Remove the `transform` line from `.card`.
```

```html
<div class="card" data-check="card">
  Card
  <div class="backdrop" data-check="backdrop">Modal</div>
</div>
```

```challenge
.card {
  width: 240px;
  height: 120px;
  margin: 40px;
  background: #e0e7ff;
  transform: translate(0, 0);
}

.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  color: white;
}
```

```solution
.card {
  width: 240px;
  height: 120px;
  margin: 40px;
  background: #e0e7ff;
}

.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  color: white;
}
```

```test page
widths: 1024
props: position
```
