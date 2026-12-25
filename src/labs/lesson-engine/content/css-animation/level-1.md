---
series: css-animation
level: 1
title: CSS Transform
lang: css
---

# CSS Transform

Moving an element by changing `top` or `left` triggers a layout recalculation — the browser has to recompute positions for the entire affected region. On low-end devices this causes visible stuttering.

`transform` moves, scales, rotates, or skews an element without affecting document flow at all. Other elements don't shift. The browser can hand transform work to the GPU compositor, which runs independently of the main thread. This is why transform-based animations are smooth even when JavaScript is busy.

By the end of this lesson you will be able to use `translate`, `scale`, `rotate`, and `skew`, combine multiple transforms in one declaration, understand the transform origin, and know why `transform` is the right tool for smooth animation.

## The four transform functions

`translate`, `scale`, `rotate`, `skew` — each operates independently or combined.

```html
<div class="transform-grid">
  <div class="t-demo">
    <div class="box t-translate">translate</div>
    <div class="t-label">translateX(20px) translateY(-10px)</div>
  </div>
  <div class="t-demo">
    <div class="box t-scale">scale</div>
    <div class="t-label">scale(1.3) — 30% larger</div>
  </div>
  <div class="t-demo">
    <div class="box t-rotate">rotate</div>
    <div class="t-label">rotate(15deg)</div>
  </div>
  <div class="t-demo">
    <div class="box t-skew">skew</div>
    <div class="t-label">skewX(15deg)</div>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.transform-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.t-demo { background: #1e293b; padding: 20px; border-radius: 10px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.box { background: #6366f1; color: white; padding: 14px 20px; border-radius: 8px; font-size: 13px; font-weight: 700; text-align: center; cursor: pointer; transition: transform 300ms ease; }
.t-label { color: #64748b; font-size: 11px; font-family: monospace; text-align: center; }
.t-translate:hover { transform: translateX(20px) translateY(-10px); }
.t-scale:hover     { transform: scale(1.3); }
.t-rotate:hover    { transform: rotate(15deg); }
.t-skew:hover      { transform: skewX(15deg); }
```

`translate` moves without affecting layout. `scale` sizes up/down from the transform origin. `rotate` spins around the transform origin (default: `center`). `skew` shears the element.

## transform-origin — the pivot point

The pivot point for `scale` and `rotate` defaults to the element's center. `transform-origin` changes it.

```html
<div class="origin-demo">
  <div class="origin-row">
    <div class="ob ob-center">center<br>(default)</div>
    <div class="ob ob-topleft">top left</div>
    <div class="ob ob-topright">top right</div>
    <div class="ob ob-bottom">bottom center</div>
  </div>
  <p class="onote">Hover to rotate. The dot shows the transform-origin.</p>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.origin-demo { background: #1e293b; padding: 20px; border-radius: 10px; }
.origin-row { display: flex; gap: 12px; justify-content: center; margin-bottom: 12px; flex-wrap: wrap; }
.ob { background: #6366f1; color: white; padding: 14px 16px; border-radius: 6px; font-size: 12px; font-weight: 700; text-align: center; line-height: 1.4; cursor: pointer; transition: transform 400ms ease; position: relative; }
.ob::after { content: '●'; position: absolute; color: #fbbf24; font-size: 10px; }
.ob-center::after   { top: 50%; left: 50%; transform: translate(-50%, -50%); }
.ob-topleft::after  { top: 2px; left: 4px; }
.ob-topright::after { top: 2px; right: 4px; }
.ob-bottom::after   { bottom: 2px; left: 50%; transform: translateX(-50%); }
.ob-center:hover    { transform: rotate(20deg); transform-origin: center center; }
.ob-topleft:hover   { transform: rotate(20deg); transform-origin: top left; }
.ob-topright:hover  { transform: rotate(20deg); transform-origin: top right; }
.ob-bottom:hover    { transform: rotate(20deg); transform-origin: bottom center; }
.onote { color: #64748b; font-size: 12px; margin: 0; }
```

**CS lens:** `transform` operates on the element's **local coordinate system**. The browser applies the transform in the order written, right-to-left in the matrix multiplication sense. `translateX(20px) rotate(45deg)` is different from `rotate(45deg) translateX(20px)` — order matters because rotation changes the axis directions.

```check
Does moving an element with `transform: translateY(-6px)` push the elements below it?
- [ ] Yes, like a margin :: Margins change the layout; transforms don't.
- [x] No: it is drawn moved, but its space in the layout stays where it was :: That is why transforms are cheap to animate: nothing else has to be laid out again.
- [ ] Only inside flexbox :: Transforms never affect layout, in any layout mode.
```

## Combining transforms — the card flip

Multiple transforms combine in one `transform` declaration. The classic "flip card" uses `rotateY(180deg)` with `perspective` and `backface-visibility`.

```html
<div class="flip-scene">
  <div class="flip-card">
    <div class="flip-front">
      <div class="flip-icon">🐍</div>
      <div class="flip-title">Python</div>
      <div class="flip-hint">Hover to flip</div>
    </div>
    <div class="flip-back">
      <div class="flip-desc">Learn Python from first principles. Variables, functions, classes, and professional tooling.</div>
      <div class="flip-cta">36 levels</div>
    </div>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 40px; font-family: system-ui; display: flex; justify-content: center; }
.flip-scene { perspective: 600px; }
.flip-card {
  width: 220px; height: 160px;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
}
.flip-scene:hover .flip-card { transform: rotateY(180deg); }
.flip-front, .flip-back {
  position: absolute; inset: 0;
  border-radius: 12px;
  backface-visibility: hidden;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 20px; box-sizing: border-box;
}
.flip-front { background: #1e293b; }
.flip-back  { background: #6366f1; transform: rotateY(180deg); }
.flip-icon  { font-size: 2rem; margin-bottom: 8px; }
.flip-title { color: #e2e8f0; font-size: 1rem; font-weight: 700; }
.flip-hint  { color: #475569; font-size: 11px; margin-top: 6px; }
.flip-desc  { color: white; font-size: 12px; line-height: 1.6; text-align: center; margin-bottom: 10px; }
.flip-cta   { background: white; color: #6366f1; padding: 6px 14px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
```

`perspective` sets the 3D depth. `transform-style: preserve-3d` allows children to exist in 3D space. `backface-visibility: hidden` hides the back of each face when it's facing away. The back face starts at `rotateY(180deg)` so it's invisible at rest and visible when flipped.

**SE lens:** GPU acceleration: `transform` is composited on the GPU — the browser does not need to re-layout or re-paint when only `transform` or `opacity` changes. This is why animations using `transform` are always smoother than ones using `left`/`top`/`width`. The Chrome DevTools Performance panel labels frames that trigger layout as expensive (red); transform-only animations don't appear there.

**Common mistakes:**
- Combining `translate` with `left`/`top` — use only `transform: translate()` for positioned movement to keep animations GPU-accelerated.
- Forgetting `transform-style: preserve-3d` on the parent — 3D child transforms flatten without it.

**Debug tip:** Add `outline: 2px solid red` to the element during development to see that transforms move the element without affecting layout. Surrounding elements stay in place — unlike `margin` or `position`.

**Next:** `@keyframes` — defining multi-step animations that run on their own timeline, not triggered by state.

## Challenge: transform_hover

Lift the card toward the reader on hover:

1. `.card`: transform transitions over `300ms` with `ease`
2. `.card:hover`: moves up `6px` and grows to `1.03` times its size, both in one `transform`

The grader hovers over the card.

The grader skips straight to where each transition or animation ends, and reads the timing you set (duration, easing) from your CSS.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Two transform functions go in one `transform`, separated by a space. A second `transform` line would replace the first.
---
`transform: translateY(-6px) scale(1.03);`
---
`.card { transition: transform 300ms ease; }`
```

```html
<div class="card" id="transform-card" data-check="card">
  <div style="font-size:2rem;">⚡</div>
  <div style="color:#e2e8f0; font-weight:700; margin-top:8px;">JavaScript</div>
</div>
```

```challenge
body { background: #0f172a; padding: 40px; font-family: system-ui; display: flex; justify-content: center; }

.card {
  background: #1e293b;
  padding: 24px;
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  /* add transition */
}

.card:hover {
  /* add transform */
}
```

```solution
body { background: #0f172a; padding: 40px; font-family: system-ui; display: flex; justify-content: center; }

.card {
  background: #1e293b;
  padding: 24px;
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  transition: transform 300ms ease;
}

.card:hover {
  transform: translateY(-6px) scale(1.03);
}
```

```test page
widths: 1024
props: transform transition-duration
```

## Challenge: grow_from_corner

On hover, the tag grows to `1.5` times its size. Grown from its centre it spills over the label to its left, so it should grow from its **left edge** instead (`transform-origin`). It eases in over `200ms`.

The grader hovers over the tag and compares where the tag ends up.

The grader skips straight to where each transition or animation ends, and reads the timing you set (duration, easing) from your CSS.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`transform-origin` sets the point that stays still while the element scales or rotates. The default is the centre.
---
`transform-origin: left center;` (or `left`)
---
`.tag:hover { transform: scale(1.5); }` and `.tag { transition: transform 200ms; }`
```

```html
<p style="font-family:system-ui;"><span data-check="label">Status:</span> <span class="tag" data-check="tag">New</span></p>
```

```challenge
.tag {
  display: inline-block;
  background: #dcfce7;
  color: #166534;
  padding: 2px 10px;
  border-radius: 999px;
}
```

```solution
.tag {
  display: inline-block;
  background: #dcfce7;
  color: #166534;
  padding: 2px 10px;
  border-radius: 999px;
  transform-origin: left center;
  transition: transform 200ms;
}

.tag:hover {
  transform: scale(1.5);
}
```

```test page
widths: 1024
props: transition-duration
hover: tag
```
