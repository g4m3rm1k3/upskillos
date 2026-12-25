---
series: css-animation
level: 6
title: Performance and Accessibility
lang: css
---

# Performance and Accessibility

Beautiful animation that causes frame drops is worse than no animation — it makes the UI feel broken. Animation that ignores user preferences for reduced motion is an accessibility failure. Both are production bugs.

This level covers the two non-negotiable constraints on any animation you ship: performance (keeping the browser's compositor happy) and accessibility (respecting `prefers-reduced-motion` for users who experience motion sickness or vertigo from animations).

By the end of this lesson you will understand what triggers layout, paint, and composite in the browser, know which CSS properties are safe to animate, use `will-change` correctly, and implement `prefers-reduced-motion` so your animations degrade gracefully for all users.

## What the browser does to render animation

The browser rendering pipeline: Style → Layout → Paint → Composite. Animations that only change `transform` and `opacity` skip Layout and Paint — they run entirely on the compositor thread (GPU). Everything else triggers the full pipeline on every frame.

```html
<div class="perf-demo">
  <div class="perf-card">
    <div class="perf-label bad-label">❌ Slow — triggers layout</div>
    <div class="bad-box">width changes</div>
    <code class="perf-code">left, width, height, margin, padding</code>
    <p class="perf-note">Causes re-layout every frame. 60fps is almost impossible for complex pages.</p>
  </div>
  <div class="perf-card">
    <div class="perf-label good-label">✓ Fast — compositor only</div>
    <div class="good-box">transform moves</div>
    <code class="perf-code">transform: translate / scale / rotate, opacity</code>
    <p class="perf-note">Runs on the GPU. Layout is not recomputed. Smooth at 60fps even on mobile.</p>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.perf-demo { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.perf-card { background: #1e293b; padding: 14px; border-radius: 10px; }
.perf-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; }
.bad-label  { color: #f87171; }
.good-label { color: #4ade80; }
@keyframes bad-anim  { from { width: 60px; } to { width: 140px; } }
@keyframes good-anim { from { transform: translateX(0); } to { transform: translateX(80px); } }
.bad-box  { background: #7f1d1d; color: white; padding: 10px; border-radius: 6px; font-size: 12px; font-weight: 700; margin-bottom: 8px; animation: bad-anim 1s ease-in-out infinite alternate; }
.good-box { background: #14532d; color: white; padding: 10px; border-radius: 6px; font-size: 12px; font-weight: 700; margin-bottom: 8px; width: 80px; animation: good-anim 1s ease-in-out infinite alternate; }
.perf-code { display: block; background: #0f172a; color: #818cf8; padding: 8px; border-radius: 4px; font-size: 10px; margin-bottom: 8px; }
.perf-note { color: #64748b; font-size: 11px; line-height: 1.5; margin: 0; }
```

**The rule:** only animate `transform` and `opacity` in production animations. For everything else — size, position, colors — use transitions for occasional state changes, not continuous keyframe animations.

## will-change — hinting the GPU

`will-change: transform` tells the browser to promote the element to its own compositor layer before the animation starts, avoiding a "first-frame jank" where the element pauses briefly as the browser promotes it mid-animation.

```html
<div class="will-change-demo">
  <div class="wc-card wc-without">
    <div class="wc-label">Without will-change</div>
    <div class="wc-box wc-no">Animates</div>
    <p class="wc-note">Browser promotes to compositor layer when animation starts. First frame may stutter.</p>
  </div>
  <div class="wc-card wc-with">
    <div class="wc-label">With will-change: transform</div>
    <div class="wc-box wc-yes">Animates</div>
    <p class="wc-note">Browser promotes the layer before animation starts. No first-frame jank.</p>
  </div>
  <div class="wc-card wc-warn">
    <div class="wc-label">⚠ Don't overuse</div>
    <p class="wc-note">Every will-change creates a new compositor layer. Too many layers consume GPU memory. Only add will-change to elements that actually animate, and remove it after animation ends.</p>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
.will-change-demo { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
.wc-card { background: #1e293b; padding: 14px; border-radius: 10px; }
.wc-label { color: #818cf8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; }
@keyframes wc-move { from { transform: translateX(0); } to { transform: translateX(30px); } }
.wc-box { color: white; padding: 10px; border-radius: 6px; font-size: 12px; font-weight: 700; margin-bottom: 8px; animation: wc-move 1s ease-in-out infinite alternate; }
.wc-no  { background: #475569; }
.wc-yes { background: #6366f1; will-change: transform; }
.wc-note { color: #64748b; font-size: 11px; line-height: 1.5; margin: 0; }
.wc-warn { background: #1c1200; }
```

## prefers-reduced-motion — accessibility

Some users experience nausea, seizures, or distraction from animation. The `prefers-reduced-motion` media query reads the operating system's "reduce motion" setting. Respecting it is not optional — it is an accessibility requirement.

```html
<div class="motion-demo">
  <div class="animated-card">
    <div class="spin-icon">⚡</div>
    <div class="card-title">Animated Card</div>
    <p class="card-body">This card has entrance animation and a spinning icon. With reduced motion, the animation is instant and the spin is removed. The content is identical.</p>
    <button class="card-btn">Start Course</button>
  </div>
  <div class="motion-note">
    <p><strong>CSS used:</strong></p>
    <code>@media (prefers-reduced-motion: reduce) {<br>
    &nbsp;&nbsp;* { animation-duration: 0.01ms !important; }<br>
    &nbsp;&nbsp;* { transition-duration: 0.01ms !important; }<br>
    }</code>
    <p>This is the nuclear option — it disables all animations sitewide. Apply it in your global CSS as a safety net, then fine-tune per component.</p>
  </div>
</div>
```

```css
body { background: #0f172a; padding: 24px; font-family: system-ui; }
@keyframes card-entrance { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes icon-spin { to { transform: rotate(360deg); } }
.motion-demo { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.animated-card { background: #1e293b; border-radius: 12px; padding: 20px; animation: card-entrance 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.spin-icon  { font-size: 2rem; display: inline-block; animation: icon-spin 2s linear infinite; margin-bottom: 10px; }
.card-title { color: #e2e8f0; font-weight: 700; font-size: 1rem; margin-bottom: 8px; }
.card-body  { color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 14px; }
.card-btn   { background: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px; }
.motion-note { background: #1e293b; border-radius: 12px; padding: 20px; }
.motion-note p { color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 10px; }
.motion-note strong { color: #e2e8f0; }
.motion-note code { display: block; background: #0f172a; color: #86efac; padding: 12px; border-radius: 6px; font-size: 11px; line-height: 1.6; }
/* Respect the user's motion preference */
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
```

`prefers-reduced-motion: reduce` fires when the user has enabled "Reduce Motion" in their OS. The CSS above sets all animation durations to `0.01ms` (effectively instant) with `!important` as a global override. This is the recommended approach from the Web Content Accessibility Guidelines (WCAG 2.1, criterion 2.3.3).

**CS lens:** The browser rendering pipeline (Style → Layout → Paint → Composite) is a **pipeline architecture** — each stage consumes the output of the previous stage. `transform` and `opacity` skip to the final stage because they only affect how the compositor reorders pre-painted layers, not what gets painted. This is analogous to instruction pipelining in CPUs: operations that avoid data hazards (dependencies on earlier stages) can execute independently on dedicated hardware. The GPU compositor is that dedicated hardware.

**SE lens:** Animation accessibility was ignored for a decade in web development. WCAG 2.1 (2018) formalized `prefers-reduced-motion` support as a guideline. Major companies now require it: Apple's Human Interface Guidelines, Google's Material Design, and GitHub's Primer design system all mandate checking this preference. The two lines of CSS above are not nice-to-have — they are the difference between a site that works for everyone and one that makes some users sick.

**Common mistakes:**
- Adding `will-change: transform` to every element — this creates hundreds of compositor layers, consuming GPU memory and making performance worse. Use it only on elements that animate frequently.
- Not testing `prefers-reduced-motion` — enable it in your OS settings and test your site. Users who need it have no other option.

**Debug tip:** In Chrome DevTools → Rendering panel → check "Emulate CSS media feature prefers-reduced-motion: reduce". Test that your site is fully usable with all animation disabled.

**Congratulations — CSS Animation complete!** You've covered transitions, transform, keyframes, easing, micro-animations, animation patterns, and performance and accessibility. The CSS curriculum continues with TypeScript Fundamentals.

```check
Which two properties can the browser animate without laying out or repainting the page?
- [ ] `width` and `height` :: Changing size moves everything around it: a new layout on every frame.
- [x] `transform` and `opacity` :: The compositor moves and fades the element's already-drawn layer.
- [ ] `top` and `left` :: These are layout properties too.
```

## Challenge: reduced_motion

The box spins forever, which some readers find distracting or even sickening. They can ask their system for less motion.

1. `.box`: `spin`, `1s`, `linear`, forever
2. for readers who prefer reduced motion: no animation at all

The grader compares the page twice: as most readers see it, and as a reader who asked for reduced motion sees it.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`@media (prefers-reduced-motion: reduce) { ... }` applies only for those readers.
---
Inside it: `.box { animation: none; }`
---
Keep the normal animation outside the query, so everyone else still gets it.
```

```html
<div class="box-wrap">
  <div class="box" id="spin-box" data-check="box">⚡</div>
</div>
```

```challenge
body { background: #0f172a; padding: 40px; font-family: system-ui; display: flex; align-items: center; justify-content: center; min-height: 200px; }

.box-wrap { display: flex; align-items: center; justify-content: center; }

@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

.box {
  background: #6366f1;
  color: white;
  width: 60px; height: 60px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.5rem;
  /* add animation */
}

/* add prefers-reduced-motion query */
```

```solution
body { background: #0f172a; padding: 40px; font-family: system-ui; display: flex; align-items: center; justify-content: center; min-height: 200px; }

.box-wrap { display: flex; align-items: center; justify-content: center; }

@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

.box {
  background: #6366f1;
  color: white;
  width: 60px; height: 60px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.5rem;
  animation: spin 1s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .box {
    animation: none;
  }
}
```

```test page
widths: 1024
props: animation-name animation-duration animation-iteration-count
motion: reduce
```

## Challenge: keep_the_fade

Each card fades in and rises `16px` (`rise`, `500ms`, `ease-out`, `both`). For readers who prefer reduced motion, keep the fade but drop the movement: give them a `fade` animation that only changes opacity, with the same timing.

The grader samples the first frame as most readers see it, and as a reduced-motion reader sees it.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
Reduced motion doesn't have to mean no animation: fades don't move anything across the screen.
---
`@keyframes fade { from { opacity: 0; } }`
---
`@media (prefers-reduced-motion: reduce) { .card { animation-name: fade; } }`
```

```html
<div class="card" data-check="card">Lesson 3: Easing</div>
```

```challenge
@keyframes rise {
  from { opacity: 0; transform: translateY(16px); }
}

.card {
  background: #e0e7ff;
  padding: 16px;
  border-radius: 10px;
  font-family: system-ui;
  animation: rise 500ms ease-out both;
}
```

```solution
@keyframes rise {
  from { opacity: 0; transform: translateY(16px); }
}

@keyframes fade {
  from { opacity: 0; }
}

.card {
  background: #e0e7ff;
  padding: 16px;
  border-radius: 10px;
  font-family: system-ui;
  animation: rise 500ms ease-out both;
}

@media (prefers-reduced-motion: reduce) {
  .card {
    animation-name: fade;
  }
}
```

```test page
widths: 1024
props: animation-duration opacity@0% transform@0%
motion: reduce
```
