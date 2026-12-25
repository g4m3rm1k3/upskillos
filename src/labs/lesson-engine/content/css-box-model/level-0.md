---
series: css-box-model
level: 0
title: The Box Model
lang: css
---

# The Box Model

Every element in CSS is a rectangular box with four layers: content, padding, border, and margin. The example below shows all four on screen — edit the values and watch the box change.

## The four layers

Try changing `padding`, `border`, and `margin` to see exactly what each layer does. The blue area is the element background — it covers content and padding but not margin.

```html
<div id="box">Content</div>
<div id="neighbour">Neighbour element</div>
```

```css
#box {
  width: 200px;
  padding: 24px;
  border: 4px solid #3b82f6;
  margin: 32px;
  background: #1e293b;
  color: #e2e8f0;
  font-family: system-ui;
}
#neighbour {
  background: #0f172a;
  color: #94a3b8;
  padding: 12px;
  font-family: system-ui;
  font-size: 13px;
}
```

Notice: the margin area is transparent — you can see the page background through it. The padding area has the same blue-grey background as the content. That is the defining difference between them.

**CS lens:** This is a compositional data structure. Each box nests inside the next. The browser lays out the page by computing these four values for every element and placing the resulting rectangles in space.

```check
A box has `width: 200px; padding: 20px; border: 4px solid; margin: 32px`. How wide is the part you see, border included?
- [ ] 200px :: That is the content only. Padding and border are added outside it.
- [x] 248px :: 200 + 20 + 20 + 4 + 4. The margin is outside the border, so it adds space around the box, not to it.
- [ ] 312px :: That adds the margins too. Margin is empty space outside the border, not part of the box.
```

## The content-box sizing trap

By default, `width` sets the content area only. Padding and border are added on top — so your box ends up wider than declared. Change `width` to `200px` and calculate what actually renders.

```html
<div id="trap">I declared width: 200px</div>
<div id="ruler" style="display:flex;margin-top:4px;">
  <div style="width:200px;height:4px;background:#3b82f6;"></div>
  <div style="width:48px;height:4px;background:#ef4444;"></div>
</div>
<p id="label">Blue = 200px declared. Red = 48px added by padding+border.</p>
```

```css
#trap {
  width: 200px;
  padding: 20px;
  border: 4px solid #6366f1;
  background: #1e293b;
  color: #e2e8f0;
  font-family: system-ui;
}
#label { color: #94a3b8; font-family: system-ui; font-size: 13px; margin: 4px 0; }
```

Total rendered width: 200 + 20 + 20 + 4 + 4 = **248px**. This surprises every developer the first time.

**SE lens:** When a layout behaves unexpectedly, the first step is always to open DevTools and inspect the box model. Wrong element size almost always means unexpected padding, border, or margin. Open DevTools now, select `#trap`, and look at the box model diagram in the Computed tab.

**Common mistakes:**
- Thinking `width: 200px` means the element is 200px on screen — by default it is 200px *content* plus padding plus border.
- Confusing padding and margin: padding has the element's background-color; margin is always transparent.
- Forgetting that `background-color` fills the padding area but NOT the margin area.

**Debug tip:** Open DevTools → Elements → select any element → look at the box at the bottom of the Computed tab. It shows exact pixel values for content, padding, border, and margin. Hover over each region to highlight that layer on the page.

**Next:** `box-sizing: border-box` — a single line that makes `width` and `height` mean what you actually want.

## Challenge: box_model

Give the box all four layers:

1. content `200px` wide
2. `20px` of padding on every side
3. a border `4px solid rgb(59, 130, 246)`
4. `32px` of margin on every side

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Each layer is its own property: `width`, `padding`, `border` and `margin`.
---
`border` takes width, style and colour in one: `border: 4px solid rgb(59, 130, 246)`.
---
With the default `content-box` sizing, `width` is the content only: the box you see is 200 + 2×20 + 2×4 = 248px wide.
```

```html
<div id="box" data-check="box">Box</div>
```

```challenge
#box {
  /* Set width, padding, border, and margin */
}
```

```solution
#box {
  width: 200px;
  padding: 20px;
  border: 4px solid rgb(59, 130, 246);
  margin: 32px;
}
```

```test page
widths: 1024
props: border-top-color border-top-style
```

## Challenge: exact_card_width

The design's card is exactly `320px` wide, border included, with `24px` of padding and a `1px` solid `#cbd5e1` border.

Keep the default `content-box` sizing (no `box-sizing` yet) and work out the `width` that gives 320px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
In `content-box`, the visible width is width + left and right padding + left and right border.
---
320 − 2×24 − 2×1 = 270.
---
`.card { width: 270px; padding: 24px; border: 1px solid #cbd5e1; }`
```

```html
<div class="card" data-check="card">Exactly 320px wide, border included.</div>
```

```challenge
.card {
  width: 320px;
  padding: 24px;
  border: 1px solid #cbd5e1;
}
```

```solution
.card {
  width: 270px;
  padding: 24px;
  border: 1px solid #cbd5e1;
}
```

```test page
widths: 1024
props: padding-left border-left-width
forbid: box-sizing
```
