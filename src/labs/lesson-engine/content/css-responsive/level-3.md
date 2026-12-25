---
series: css-responsive
level: 3
title: Responsive Typography
lang: css
---

# Responsive Typography

Text that reads comfortably on a desktop can be too small to read on a phone, or a headline that fits on one line at 1280px wraps awkwardly on a 390px screen. Typography that works at every size requires deliberate sizing decisions, not just scaling everything down.

CSS provides two complementary tools: `rem` for sizing that respects the user's browser preference, and `clamp()` for font sizes that scale fluidly between a minimum and maximum without any `@media` query.

By the end of this lesson you will understand the difference between `px`, `em`, and `rem` for typography, be able to write fluid type scales using `clamp()`, and know how line-length and line-height interact with readability across screen sizes.

## rem — root-relative sizing

`rem` (root em) is always relative to the `html` element's font size. Because browsers default the `html` font size to `16px`, `1rem = 16px` — unless you or the user overrides it.

```html
<div class="type-demo">
  <p class="px-text">This text is 16px — fixed forever regardless of browser settings.</p>
  <p class="rem-text">This text is 1rem — scales with the user's preferred font size.</p>
  <div class="scale-demo">
    <span class="t-xs">0.75rem — captions</span>
    <span class="t-sm">0.875rem — small text</span>
    <span class="t-base">1rem — body</span>
    <span class="t-lg">1.125rem — large body</span>
    <span class="t-xl">1.25rem — subheading</span>
    <span class="t-2xl">1.5rem — heading</span>
    <span class="t-3xl">2rem — display</span>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.type-demo { display: flex; flex-direction: column; gap: 12px; }
.px-text  { color: #dc2626; font-size: 16px; background: #1e293b; padding: 10px 14px; border-radius: 8px; margin: 0; }
.rem-text { color: #059669; font-size: 1rem; background: #1e293b; padding: 10px 14px; border-radius: 8px; margin: 0; }
.scale-demo { background: #1e293b; padding: 14px; border-radius: 8px; display: flex; flex-direction: column; gap: 4px; }
.t-xs   { color: #94a3b8; font-size: 0.75rem; }
.t-sm   { color: #94a3b8; font-size: 0.875rem; }
.t-base { color: #94a3b8; font-size: 1rem; }
.t-lg   { color: #e2e8f0; font-size: 1.125rem; }
.t-xl   { color: #e2e8f0; font-size: 1.25rem; font-weight: 600; }
.t-2xl  { color: #e2e8f0; font-size: 1.5rem; font-weight: 700; }
.t-3xl  { color: #818cf8; font-size: 2rem; font-weight: 800; }
```

**CS lens:** `rem` creates a **single source of truth** for font scaling. If you set `html { font-size: 18px }` inside a media query, every `rem` value on the page scales proportionally — one rule changes everything. This is the same principle as a design token system.

## clamp() — fluid sizing without breakpoints

`clamp(minimum, ideal, maximum)` returns a value that grows with the viewport but never goes below `minimum` or above `maximum`. The ideal value is usually a `vw` expression.

```html
<div class="clamp-demo">
  <h1 class="fluid-heading">Fluid Heading</h1>
  <p class="fluid-body">This paragraph text uses clamp() to stay comfortable at any screen width. On very narrow screens it's small; on very wide screens it caps out.</p>
  <div class="clamp-explain">
    <div class="ce-row"><span class="ce-prop">h1</span><span class="ce-val">clamp(1.5rem, 5vw, 3rem)</span><span class="ce-note">min 24px → grows with width → max 48px</span></div>
    <div class="ce-row"><span class="ce-prop">p</span><span class="ce-val">clamp(0.9rem, 2vw, 1.1rem)</span><span class="ce-note">min 14.4px → grows → max 17.6px</span></div>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.clamp-demo { background: #1e293b; padding: 24px; border-radius: 12px; }
.fluid-heading { color: #818cf8; font-size: clamp(1.5rem, 5vw, 3rem); margin: 0 0 12px; line-height: 1.2; }
.fluid-body { color: #94a3b8; font-size: clamp(0.9rem, 2vw, 1.1rem); line-height: 1.7; margin: 0 0 20px; }
.clamp-explain { display: flex; flex-direction: column; gap: 8px; }
.ce-row { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; background: #0f172a; padding: 10px; border-radius: 6px; }
.ce-prop { color: #f59e0b; font-weight: 700; font-size: 13px; font-family: monospace; min-width: 24px; }
.ce-val  { color: #818cf8; font-family: monospace; font-size: 12px; }
.ce-note { color: #64748b; font-size: 11px; }
```

`clamp(1.5rem, 5vw, 3rem)` — the middle value `5vw` grows as the viewport widens. At 300px wide: `5% × 300 = 15px` → below minimum → clamps to `1.5rem (24px)`. At 800px wide: `5% × 800 = 40px` → between min and max → uses `40px`. At 1200px wide: `5% × 1200 = 60px` → above maximum → clamps to `3rem (48px)`.

```check
What size is `font-size: clamp(1.5rem, 4vw, 2.5rem)` in an 800px wide window?
- [x] 32px :: 4vw of 800px is 32px, between 24px and 40px, so the preferred value is used.
- [ ] 24px :: The minimum only applies when 4vw would be smaller, under 600px wide.
- [ ] 40px :: The maximum only applies from 1000px wide.
```

## A fluid type scale

A complete typographic scale using `clamp()` for all heading levels and body text. No media queries needed for type.

```html
<article class="article">
  <h1>The Future of CSS</h1>
  <p class="lead">CSS has evolved from a simple style sheet language into a powerful system for building complex, responsive, and animated interfaces.</p>
  <h2>Container Queries</h2>
  <p>Container queries let components respond to their parent's size, not the viewport. This unlocks truly reusable responsive components.</p>
  <h3>The @container rule</h3>
  <p>Define a containment context, then write queries against it. Each component is self-contained.</p>
  <small>Published July 2026 · 5 min read</small>
</article>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.article { max-width: 65ch; background: #1e293b; padding: 32px; border-radius: 12px; }
h1   { color: #e2e8f0; font-size: clamp(1.75rem, 4vw, 2.5rem); line-height: 1.15; margin: 0 0 16px; }
.lead{ color: #94a3b8; font-size: clamp(1rem, 2vw, 1.2rem); line-height: 1.7; margin: 0 0 24px; }
h2   { color: #e2e8f0; font-size: clamp(1.25rem, 2.5vw, 1.75rem); line-height: 1.3; margin: 24px 0 12px; }
h3   { color: #e2e8f0; font-size: clamp(1.1rem, 2vw, 1.3rem); line-height: 1.4; margin: 20px 0 8px; }
p    { color: #94a3b8; font-size: clamp(0.9rem, 1.5vw, 1rem); line-height: 1.75; margin: 0 0 16px; }
small{ color: #64748b; font-size: 0.8rem; }
```

**SE lens:** The `65ch` max-width is the ideal line length for reading (about 65 characters). Combined with fluid `clamp()` sizing, this creates typography that is comfortable at any viewport without a single `@media` rule. In design systems like Tailwind or Chakra UI, this is called a "fluid type scale" — `clamp()` replaces separate mobile/desktop font-size tokens.

**Common mistakes:**
- Using `vw` alone for font sizes (`font-size: 4vw`) — it will be unreadably small on mobile and huge on a wide monitor. Always wrap it in `clamp()`.
- Setting `html { font-size: 62.5% }` to make `1rem = 10px` — this forces all users' font preferences to scale from a smaller base. It's an old hack that breaks accessibility.

**Debug tip:** In Chrome DevTools, computed styles show the resolved `clamp()` value alongside the declaration. You can also use the `calc()` equivalent to understand what value you'd get at a specific width.

**Next:** Responsive images and media — making images and video resize correctly, maintain aspect ratio, and load appropriate sizes.

## Challenge: fluid_type

Make the text fluid, with no breakpoints:

1. `h1`: `4vw`, but never under `1.5rem` or over `2.5rem`
2. `p`: `1.5vw`, but never under `0.9rem` or over `1.1rem`

The grader checks 375px, 768px and 1280px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`clamp(min, preferred, max)` uses the preferred value while it sits between the limits.
---
`h1 { font-size: clamp(1.5rem, 4vw, 2.5rem); }`
---
`p { font-size: clamp(0.9rem, 1.5vw, 1.1rem); }`
```

```html
<div class="article" data-check="article">
  <h1 id="title" data-check="title">Fluid Typography</h1>
  <p id="body" data-check="body">This text should scale fluidly with the viewport width, staying within minimum and maximum bounds.</p>
</div>
```

```challenge
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.article { background: #1e293b; padding: 24px; border-radius: 12px; }

h1 {
  color: #818cf8;
  margin: 0 0 12px;
  /* add clamp() font-size */
}

p {
  color: #94a3b8;
  line-height: 1.7;
  margin: 0;
  /* add clamp() font-size */
}
```

```solution
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.article { background: #1e293b; padding: 24px; border-radius: 12px; }

h1 {
  color: #818cf8;
  margin: 0 0 12px;
  font-size: clamp(1.5rem, 4vw, 2.5rem);
}

p {
  color: #94a3b8;
  line-height: 1.7;
  margin: 0;
  font-size: clamp(0.9rem, 1.5vw, 1.1rem);
}
```

```test page
widths: 375 768 1280
props: font-size
```

## Challenge: fluid_section_padding

The section's padding should breathe with the window: `5vw` on every side, but at least `16px` and at most `48px`.

The grader checks 375px, 768px and 1280px.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`clamp()` works for any length, not only font sizes.
---
At 375px, 5vw is under 16px; at 1280px it is over 48px.
---
`.section { padding: clamp(16px, 5vw, 48px); }`
```

```html
<section class="section" data-check="section"><h2 style="margin:0;" data-check="heading">Why learn CSS?</h2></section>
```

```challenge
.section {
  background: #e0e7ff;
}
```

```solution
.section {
  background: #e0e7ff;
  padding: clamp(16px, 5vw, 48px);
}
```

```test page
widths: 375 768 1280
props: padding-top
```
