---
series: css-responsive
level: 0
title: The Viewport and CSS Pixels
lang: css
---

# The Viewport and CSS Pixels

A layout that looks perfect on your laptop becomes unreadable on a phone — text is too small, elements overlap, columns don't fit. Responsive design is the practice of writing CSS that works at any screen size: from a 320px phone to a 2560px monitor, without separate stylesheets for each device.

Before writing responsive CSS, you need to understand a non-obvious fact: a pixel in CSS is not the same as a pixel on the screen, and mobile browsers lie about how wide they are.

By the end of this lesson you will understand the viewport, know why the viewport meta tag is mandatory, and be able to choose the right CSS unit (`px`, `%`, `vw`, `vh`, `rem`) for each situation.

## The problem: mobile browsers lie about their width

Without any responsive setup, a mobile browser pretends it is 980px wide (or similar), renders the page at that width, then zooms out so the whole thing fits on a 390px screen. Text becomes unreadable. This is why the viewport meta tag exists.

```html
<div class="demo">
  <div class="box narrow">320px — real phone CSS width</div>
  <div class="box medium">768px — tablet CSS width</div>
  <div class="box wide">1280px — desktop CSS width</div>
  <p class="note">A CSS pixel (px) is NOT a screen pixel. On a Retina screen, 1 CSS px = 2 or 3 device pixels. CSS always works in CSS pixels — device pixel ratio is invisible to your layout code.</p>
</div>
```

```css
body { background: #0f172a; padding: 16px; font-family: system-ui; }
.demo { display: flex; flex-direction: column; gap: 10px; }
.box { color: white; padding: 12px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; }
.narrow  { background: #dc2626; width: 100%; max-width: 320px; }
.medium  { background: #d97706; width: 100%; max-width: 768px; }
.wide    { background: #059669; width: 100%; }
.note { color: #64748b; font-size: 12px; line-height: 1.6; background: #1e293b; padding: 12px; border-radius: 8px; margin: 0; }
```

**The viewport meta tag** — `<meta name="viewport" content="width=device-width, initial-scale=1">` — tells the mobile browser: "stop pretending to be 980px wide. Use the actual device CSS width." This one tag is mandatory for every responsive page. Without it, media queries won't work correctly on real devices.

## vw and vh — viewport units

`vw` and `vh` are always relative to the viewport (the browser window), unlike `%` which is relative to the parent. `1vw` = 1% of viewport width. `100vh` = full viewport height.

```html
<div class="demo-vw">
  <div class="bar b25">25vw — always 25% of window width</div>
  <div class="bar b50">50vw — always 50% of window width</div>
  <div class="bar b75">75vw — always 75% of window width</div>
</div>
<div class="hero">
  <div class="hero-inner">100vh tall — fills the viewport height</div>
</div>
```

```css
body { background: #0f172a; padding: 0; margin: 0; font-family: system-ui; }
.demo-vw { padding: 16px; display: flex; flex-direction: column; gap: 8px; }
.bar { color: white; padding: 12px; border-radius: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; }
.b25 { background: #6366f1; width: 25vw; min-width: 80px; }
.b50 { background: #8b5cf6; width: 50vw; min-width: 120px; }
.b75 { background: #a855f7; width: 75vw; min-width: 160px; }
.hero { background: #1e293b; display: flex; align-items: center; justify-content: center; min-height: 200px; margin: 16px; border-radius: 12px; }
.hero-inner { color: #94a3b8; font-size: 14px; font-weight: 600; }
```

**CS lens:** The viewport is a **coordinate space** — all CSS lengths are relative to it or to ancestor elements. `vw`/`vh` create a direct dependency on the viewport coordinate space, bypassing all ancestor sizing. This is why they're perfect for full-bleed headers or hero sections.

```check
On a phone, why can `height: 100vh` be taller than the part of the page you can see?
- [ ] Phones don't support `vh` :: They do; the question is which height it means.
- [x] `vh` uses the largest viewport, as if the address bar were hidden :: When the bar is showing, 100vh overflows. `100dvh` follows the bar as it appears and disappears.
- [ ] `vh` includes the keyboard :: The on-screen keyboard isn't part of either measurement by default.
```

## The responsive size units comparison

`px`, `%`, `vw`, `em`, `rem` — each measures space differently. The right unit for each job eliminates media query overrides.

```html
<div class="comparison">
  <div class="row">
    <span class="lbl">font-size: 16px</span>
    <span class="demo px-demo">Aa</span>
    <span class="note">Fixed. Never scales.</span>
  </div>
  <div class="row">
    <span class="lbl">font-size: 1rem</span>
    <span class="demo rem-demo">Aa</span>
    <span class="note">Relative to root (html). Respects user's browser font setting.</span>
  </div>
  <div class="row">
    <span class="lbl">width: 80%</span>
    <span class="demo pct-demo">Box</span>
    <span class="note">Relative to parent container width.</span>
  </div>
  <div class="row">
    <span class="lbl">width: 50vw</span>
    <span class="demo vw-demo">Box</span>
    <span class="note">Relative to the viewport — ignores parent.</span>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 20px; font-family: system-ui; }
.comparison { display: flex; flex-direction: column; gap: 10px; }
.row { display: flex; align-items: center; gap: 12px; background: #1e293b; padding: 10px 14px; border-radius: 8px; flex-wrap: wrap; }
.lbl { color: #818cf8; font-size: 11px; font-weight: 700; font-family: monospace; min-width: 140px; }
.demo { background: #6366f1; color: white; padding: 8px 12px; border-radius: 6px; font-weight: 700; }
.note { color: #64748b; font-size: 12px; flex: 1; }
.px-demo  { font-size: 16px; }
.rem-demo { font-size: 1rem; }
.pct-demo { width: 80%; }
.vw-demo  { width: min(50vw, 200px); }
```

**SE lens:** Using the right unit for the job eliminates the need for media query overrides. `width: 100%` on an image means it'll never overflow its container — no `@media` needed. `font-size: 1rem` means user preferences are respected — a user who sets their browser font to 20px gets proportionally larger text.

**Common mistakes:**
- Forgetting the viewport meta tag — media queries will not fire correctly on mobile.
- Using `100vh` on mobile — mobile browsers have a collapsing URL bar that makes `100vh` taller than the visible area. Use `100dvh` (dynamic viewport height) or `min-height: 100vh` instead.

**Debug tip:** In Chrome DevTools, click the device toggle (Ctrl+Shift+M) to simulate mobile widths. The ruler at the top shows CSS pixel width — this is what your media queries react to.

**Next:** `@media` queries — the syntax for applying different CSS at different viewport widths.

## Challenge: viewport_units

Size the hero with viewport units, so it scales with the window:

1. `.hero`: at least half the window's height (`50vh`)
2. the heading: `8vw`, so it grows with the window's width

The grader checks a phone (375px) and a desktop (1024px) window, both 900px tall.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`1vh` is 1% of the window's height; `1vw` is 1% of its width.
---
`min-height: 50vh` is 450px in a 900px tall window; the hero can still grow if its content needs more.
---
`h1 { font-size: 8vw; }` is 30px on the phone and about 82px on the desktop.
```

```html
<div class="hero" data-check="hero">
  <h1 id="hero-title" data-check="title">Full Width Hero</h1>
</div>
```

```challenge
body { margin: 0; background: #0f172a; font-family: system-ui; }

.hero {
  background: #6366f1;
  display: flex;
  align-items: center;
  justify-content: center;
}

h1 { color: white; font-size: 1.5rem; margin: 0; }
```

```solution
body { margin: 0; background: #0f172a; font-family: system-ui; }

.hero {
  background: #6366f1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 50vh;
}

h1 { color: white; font-size: 8vw; margin: 0; }
```

```test page
widths: 375 1024
props: font-size
```

## Challenge: vmin_logo

The splash logo is a square that should always fit the window whichever way round it is: `40vmin` wide and tall, so it uses 40% of the window's **smaller** side.

The grader checks a narrow (375px) and a wide (1024px) window, both 900px tall.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`vmin` is 1% of whichever is smaller, width or height. `vmax` is the larger.
---
In the 375 by 900 window, 40vmin is 150px. In the 1024 by 900 one, it is 360px.
---
`.logo { width: 40vmin; height: 40vmin; }`
```

```html
<div class="splash"><div class="logo" data-check="logo"></div></div>
```

```challenge
.splash {
  display: grid;
  place-items: center;
}

.logo {
  background: #6366f1;
  border-radius: 24px;
}
```

```solution
.splash {
  display: grid;
  place-items: center;
}

.logo {
  width: 40vmin;
  height: 40vmin;
  background: #6366f1;
  border-radius: 24px;
}
```

```test page
widths: 375 1024
props: display
```
