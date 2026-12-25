---
series: css-layout
level: 4
title: "position: fixed and sticky"
lang: css
---

# position: fixed and sticky

`position: fixed` and `position: sticky` extend the positioning system into scroll behaviour. Fixed elements stay anchored to the viewport regardless of scrolling. Sticky elements behave like normal flow elements until a scroll threshold is crossed, then "stick" to a specified edge until their parent scrolls out of view.

## position: fixed — stays put during scroll

A fixed element is removed from normal flow and positioned relative to the **viewport** — the visible browser window. It does not scroll with the page. Run this and scroll the content area to see `#nav` stay at the top.

```html
<div style="position:relative;height:300px;overflow-y:auto;border:1px solid #334155;">
  <nav id="nav">Fixed Nav</nav>
  <div style="height:600px;padding:80px 16px 16px;color:#e2e8f0;font-family:system-ui;">
    <p>Scroll me — the nav stays fixed at the top of the viewport.</p>
    <p style="margin-top:200px;">Still scrolling...</p>
    <p style="margin-top:200px;">And the nav is still there.</p>
  </div>
</div>
```

```css
#nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 48px;
  background: #0f172a;
  color: #e2e8f0;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-family: system-ui;
  font-weight: 600;
  z-index: 100;
}
```

The containing block for `position: fixed` is always the **viewport** — never an ancestor element, even if the ancestor has `position: relative`. One exception: if any ancestor has `transform`, `filter`, or `perspective` applied, the fixed element anchors to that ancestor instead.

**CS lens:** Fixed positioning is a paint-only operation after layout. The element is laid out in a zero-size slot (it is out of flow), then the rendering engine paints it at the viewport-relative position on every frame independently of the scroll offset.

## position: sticky — scroll-triggered pin

A sticky element flows normally **until it reaches a defined scroll position**, then it "sticks" at that position until its parent scrolls out of view. It must have at least one offset property (`top`, `bottom`, `left`, or `right`) or it never sticks.

```html
<div style="height:300px;overflow-y:auto;border:1px solid #334155;font-family:system-ui;">
  <div style="padding:8px;color:#94a3b8;">Scroll down inside this box</div>
  <h3 id="section-head">Section Header — I am sticky</h3>
  <div style="height:400px;padding:8px 16px;color:#e2e8f0;">
    <p>Content below the sticky header.</p>
    <p style="margin-top:150px;">Keep scrolling...</p>
    <p style="margin-top:150px;">The header follows until the parent exits the viewport.</p>
  </div>
</div>
```

```css
#section-head {
  position: sticky;
  top: 0;
  margin: 0;
  padding: 10px 16px;
  background: #1e293b;
  color: #e2e8f0;
}
```

Sticky is the combination of `relative` and `fixed`: it occupies space in normal flow (like relative) and can pin to a scroll position (like fixed). Its "stuck" behaviour ends when the parent element scrolls out of view.

**SE lens:** `position: fixed` is standard for navigation bars, cookie banners, and floating action buttons. `position: sticky` is standard for table headers, section navigation, filter bars, and sticky sidebars — anything that should contextually pin as the user scrolls past.

**Common mistakes:**
- An ancestor with `overflow: hidden` or `overflow: auto` breaks `position: sticky` — sticky elements can only stick within their scroll container, and `overflow: hidden/auto` creates a new scroll container that blocks the sticking behaviour.
- Forgetting to set `top` (or another offset) on a sticky element — without it, the element never sticks, with no error or warning.
- Using `position: fixed` inside a transformed ancestor and wondering why it is not viewport-relative — `transform` creates a new containing block and overrides the viewport anchor.

**Debug tip:** For sticky not working: in DevTools, select the sticky element and look at the Computed tab — if `position` shows as `static` instead of `sticky`, an ancestor with `overflow: hidden/auto/scroll` is blocking it. Walk the ancestor chain checking `overflow` values.

**Next:** Floats — the legacy positioning tool for text wrapping and the original multi-column layout technique, still found in millions of production stylesheets.

```check
A heading has `position: sticky` but no `top`, `bottom`, `left` or `right`. What does it do when you scroll?
- [ ] It sticks to the top of the window :: Sticky needs to know where to stick. Without an offset there is no threshold.
- [x] It scrolls away like a normal element :: With no offset, sticky never sticks: it behaves like `position: relative`.
- [ ] It becomes fixed :: Sticky never takes an element out of the flow.
```

## Challenge: fixed and sticky

Pin the navigation to the window and make the section heading sticky:

1. `#nav`: `position: fixed` at `top: 0`, background `rgb(15, 23, 42)`
2. `#section-head`: `position: sticky` at `top: 60px`, background `rgb(30, 41, 59)`

The grader measures the page before any scrolling: the fixed nav leaves the flow, so the content moves up under it.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`position: fixed` places an element against the window; it takes no space in the page any more.
---
`position: sticky; top: 60px` keeps the heading in the flow until scrolling would take it above 60px, then holds it there, below the 60px nav.
---
Both need their `top`; sticky without one never sticks.
```

```html
<nav id="nav" style="width:100%;height:60px;padding:0 16px;box-sizing:border-box;" data-check="nav"></nav>
<div style="height:400px;overflow-y:auto;" data-check="scroller">
  <h2 id="section-head" style="padding:8px;color:white;" data-check="section head">Section Header</h2>
  <p>Content below...</p>
</div>
```

```challenge
/* Apply fixed and sticky positioning */
```

```solution
#nav {
  position: fixed;
  top: 0;
  background-color: rgb(15, 23, 42);
}

#section-head {
  position: sticky;
  top: 60px;
  background-color: rgb(30, 41, 59);
}
```

```test page
widths: 1024
props: position top background-color
```

## Challenge: cookie_bar

The cookie notice should be pinned to the bottom of the window, full width, whatever is scrolled. It should not take up space in the page.

The grader draws your page and the finished design side by side and compares the elements: their size, position and the styles this challenge is about. It tells you which element differs and how.

```hint
`position: fixed` pins it to the window and removes it from the flow.
---
`bottom: 0` puts it at the bottom. `left: 0; right: 0` stretches it across the full width.
---
`.cookie-bar { position: fixed; bottom: 0; left: 0; right: 0; }`
```

```html
<p data-check="page text">Page content.</p>
<div class="cookie-bar" data-check="cookie bar">We use cookies to remember your progress. <button>OK</button></div>
```

```challenge
.cookie-bar {
  background: #0f172a;
  color: white;
  padding: 12px 16px;
}
```

```solution
.cookie-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #0f172a;
  color: white;
  padding: 12px 16px;
}
```

```test page
widths: 375 1024
props: position
```
